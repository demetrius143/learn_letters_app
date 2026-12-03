# Privacy notes — prototype

This prototype does not intentionally persist user data.

- The score and current round are held in application memory only.
- No analytics, advertising, login, backend, or database is included.
- No microphone audio is saved by the app.
- Android speech recognition is provided by the device's configured recognition service. That service may send audio to its provider unless on-device recognition is available and selected by the service.
- Android text-to-speech uses an installed system voice where available.

For a child-directed public release, review the speech provider's data handling, provide an appropriate privacy notice, and test the app's data flows on the actual target device.
