# SynboWallet brand assets

Shipped with `@synbo/bridge-sdk` for third-party Connect UIs.

| File | Size | Use |
|------|------|-----|
| `synbo-mark-128.png` | 128×128 | Wallet list / button icon |
| `synbo-mark.png` | 512×512 | High-res mark |
| `synbo-app-icon.png` | 1024×1024 | App icon style |

In code, prefer `SYNBO_WALLET.icon` (PNG data URI of the 128px mark) so `<img src>` works without copying files.

After replacing PNGs, regenerate the data URI:

```bash
# from FrontApp/sdk/bridge-sdk
python3 scripts/generate-logo-data.py
```
