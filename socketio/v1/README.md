# Socket.IO V8: Direct Display Delivery

The active Socket.IO server is attached at `/socket.io/v8`. Doctors select an online Display by its Display UUID or Display number. The server sends each token directly to that Display socket; there are no channel IDs, rooms, or channel messages in the active protocol.

## Protocol

Initialize a Display or Doctor:

```js
{ type: "display.register", uuid: "saved-display-uuid" }
{ type: "doctor.init" }
```

List online Displays:

```js
{ type: "doctor.displays.list" }
```

Select a Display using its UUID or Display number:

```js
{ type: "doctor.display.select", displayOid: "display-uuid" }
{ type: "doctor.display.select", displayHuid: 150 }
```

Send a token to the selected Display:

```js
{ type: "doctor.token.send", data: { type: "token.call", number: "7", sentAt: 1796774400000 } }
```

The server delivers that payload to the selected Display as `display.token` and acknowledges with `doctor.token.result`. A Doctor can only send to a Display that is currently online.

## Display identity migration

Display UUIDs and Display numbers continue from `data/displays-v12.json` (with `data/displays.json` as a legacy fallback). Existing channel IDs are ignored and removed from the persisted records during migration. Display numbers remain the human-readable selector; the UUID remains the stable identity used by QR links and direct routing.

## Frontends

- Display V3: `/display/v3/`
- Doctor V2: `/doctor/v2/`

This is a single-process in-memory Socket.IO registry with JSON persistence for Display identities. Horizontal scaling requires shared state and a Socket.IO adapter.
