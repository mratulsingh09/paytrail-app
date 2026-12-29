# Contributing

## Setup

You need Node 22 or newer.

```sh
npm ci
npm test
npm run dev
```

## Pull requests

- Open them against the **default branch** of this repository.
- Put `Closes #N` in the description, where `N` is the issue you are working on.
- `npm test` and `npm run build` must pass.
- For a visible change, add a screenshot.

## Rules that must hold

- Never ask for or send a secret key.
- Keep addresses out of page URLs, logs and analytics.
- Text written by a sender (memo, reason) is untrusted. Keep the CSV formula guard.
- Every statement says it is not tax advice.
- No paid services.
