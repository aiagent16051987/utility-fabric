# Permission model demonstration

The dashboard's Host Permissions section demonstrates the host capability contract using the bundled Local Preferences module.

1. Load the dashboard. The `local-storage` permission starts denied.
2. Select **Test granted storage permission**. The host must reject execution with `Host permission denied: local-storage`.
3. Grant `local-storage) through the explicit confirmation prompt.
4. Run the test again. HostRuntime supplies the host-owned storage adapter only to the module whose manifest declares that permission.
5. Revoke the permission and run the test again. A newly constructed HostRuntime must reject execution.

The consent ledger is in memory for this demo and resets after refresh. The preference value itself is stored locally. This demonstration validates the supported SDK capability contract; it does not sandbox malicious bundled code or constrain arbitrary browser globals.
