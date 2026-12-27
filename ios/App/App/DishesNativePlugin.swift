import Capacitor
import Foundation
import Security

/// Keeps the sign-in session in the Keychain. Sticker writing and push are Android-only for now.
@objc(DishesNativePlugin)
class DishesNativePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DishesNativePlugin"
    let jsName = "DishesNative"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getSecure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSecure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "removeSecure", returnType: CAPPluginReturnPromise)
    ]

    @objc func getSecure(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { return call.reject("Missing storage key.") }
        var query = item(key)
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        switch status {
        case errSecSuccess:
            let value = (result as? Data).flatMap { String(data: $0, encoding: .utf8) }
            call.resolve(value.map { ["value": $0] } ?? [:])
        case errSecItemNotFound:
            // resolve() without data reaches JavaScript as undefined, not an empty object.
            call.resolve([:])
        default:
            call.reject("Could not read sign-in (\(status)).")
        }
    }

    @objc func setSecure(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), let value = call.getString("value") else {
            return call.reject("Missing storage value.")
        }
        let attributes: [String: Any] = [
            kSecValueData as String: Data(value.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        var status = SecItemUpdate(item(key) as CFDictionary, attributes as CFDictionary)
        if status == errSecItemNotFound {
            status = SecItemAdd(item(key).merging(attributes) { $1 } as CFDictionary, nil)
        }
        if status == errSecSuccess { call.resolve() } else { call.reject("Could not save sign-in securely (\(status)).") }
    }

    @objc func removeSecure(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { return call.reject("Missing storage key.") }
        let status = SecItemDelete(item(key) as CFDictionary)
        if status == errSecSuccess || status == errSecItemNotFound {
            call.resolve()
        } else {
            call.reject("Could not clear sign-in.")
        }
    }

    private func item(_ key: String) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "chip-in.secure-storage",
            kSecAttrAccount as String: key
        ]
    }
}
