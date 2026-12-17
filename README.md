# Lunyx

**Work in progress, not a complete client.** This repository targets Minecraft Java 26.4 with Fabric. It is not compatible with 26.3 or 1.21.4. The Gradle build and tests have passed in GitHub Actions; the mod has not been tested in-game.

Version 0.1.1 fixes the invalid unbound-key code used by 0.1.0 and repairs old Lunyx keybinds in `options.txt` on startup. If similar errors continue, other mods may also have invalid keybinds.

## Current implementation

- Fabric client entrypoint and tick event bus with owner-scoped subscriptions.
- Module manager, categories, toggle lifecycle, and typed settings with conditional visibility.
- Basic `HUD` module with watermark, coordinates and width-sorted enabled-module list; enable it with `.toggle HUD`. These elements currently have fixed positions.
- Sprint module; toggle it with `.toggle Sprint`. Its `StopOnSneak` setting is changed with `.set Sprint StopOnSneak true` or `false`.
- Local chat commands: `.help`, `.toggle`, `.bind`, `.set`, `.friend add/remove/list`, `.config save/load/list/delete`, `.modules`, and `.panic` (disables modules).
- JSON profiles in `.minecraft/lunyx/configs/`; `default` is loaded at startup when present and saved on shutdown. Friends are saved in profiles.

## Not implemented

The requested ClickGUI, HUD editor and remaining HUD elements, mixin hooks, GUI controls, remaining events, and the other requested modules are not implemented. The friend list is persisted but no target filtering uses it yet. The panic command disables the HUD module along with the other modules. Compiled JARs are build artifacts, not committed to the repository.

## Build and run

Use JDK 25. Minecraft 26.1 and newer ship unobfuscated, so Yarn mappings are not used. The Fabric versions are from [Fabric's development page](https://fabricmc.net/develop/) for 26.4. Gradle needs access to Fabric Maven, Maven Central, Gradle services, and Minecraft's download servers.

```sh
./gradlew build
./gradlew runClient
```

If the build succeeds, the distributable JAR is in `build/libs/` (not the sources JAR). Install Fabric Loader 0.20.1 or newer and Fabric API 0.169.4+26.4 or newer for 26.4 and place the JAR in the game's `mods` directory. The GitHub Actions workflow builds and uploads JARs on pushes and pull requests.

## Adding a module

Extend `Module`, register settings with `add`, and subscribe to events in `onEnable` using `listen`; subscriptions are removed automatically when disabled. Implement cleanup in `onDisable`. Register the module in `LunyxClient` and ensure all game-state access handles an absent player or world. `Sprint` demonstrates the current lifecycle.
