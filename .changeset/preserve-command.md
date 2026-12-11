---
"catwalk": patch
---

New `:preserve [name] [location]` command: keeps the conversation in `<location>/<name>/` (default `.catwalk/preserved/<conversation>`), and saving again updates the same copy. Set the default location with `preserveDir` in `.catwalk/catwalk.config.ts`. `:snapshot` stays for debugging snapshots, which never overwrite.
