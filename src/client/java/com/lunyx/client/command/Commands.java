package com.lunyx.client.command;

import com.lunyx.client.config.Profiles;
import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.setting.Setting;
import com.lunyx.client.util.Keys;
import java.io.IOException;
import java.util.Arrays;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/** Consumes dot-prefixed chat locally; messages are never sent to the server. */
public final class Commands {
    private final ModuleManager modules;
    private final Profiles profiles;
    private final Consumer<String> output;
    public Commands(ModuleManager modules, Profiles profiles, Consumer<String> output) {
        this.modules = modules; this.profiles = profiles; this.output = output;
    }
    public boolean allowChat(String message) {
        if (!message.startsWith(".")) return true;
        String[] args = message.substring(1).trim().split("\\s+");
        try { execute(args); }
        catch (IllegalArgumentException | IOException | IllegalStateException e) { output.accept("Error: " + e.getMessage()); }
        return false;
    }
    private Module module(String name) {
        return modules.find(name).orElseThrow(() -> new IllegalArgumentException("Unknown module: " + name));
    }
    private static void require(String[] args, int size, String usage) {
        if (args.length < size) throw new IllegalArgumentException("Usage: " + usage);
    }
    private void execute(String[] args) throws IOException {
        switch (args[0].toLowerCase(java.util.Locale.ROOT)) {
            case "help" -> output.accept(".help, .toggle <module>, .bind <module> <key>, .set <module> <setting> <value>, .friend add/remove/list, .config save/load/list/delete, .modules, .panic");
            case "toggle" -> { require(args, 2, ".toggle <module>"); module(args[1]).toggle(); }
            case "bind" -> {
                require(args, 3, ".bind <module> <key>");
                Module target = module(args[1]);
                target.key(Keys.parse(args[2]));
                output.accept(target.name() + " bound to " + args[2].toUpperCase(java.util.Locale.ROOT));
            }
            case "modules" -> output.accept(modules.all().stream().map(m -> m.name() + (m.enabled() ? " [on]" : " [off]")).collect(Collectors.joining(", ")));
            case "panic" -> { modules.disableAll(); output.accept("All modules disabled."); }
            case "set" -> {
                require(args, 4, ".set <module> <setting> <value>");
                Module target = module(args[1]);
                Setting<?> setting = target.settings().stream().filter(s -> s.name().equalsIgnoreCase(args[2])).findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Unknown setting: " + args[2]));
                setting.parse(String.join(" ", Arrays.copyOfRange(args, 3, args.length)));
                output.accept(target.name() + "." + setting.name() + " = " + setting.get());
            }
            case "friend" -> {
                require(args, 2, ".friend add/remove/list [name]");
                switch (args[1].toLowerCase(java.util.Locale.ROOT)) {
                    case "list" -> output.accept("Friends: " + String.join(", ", profiles.friends()));
                    case "add", "remove" -> {
                        require(args, 3, ".friend add/remove <name>");
                        if (!args[2].matches("[A-Za-z0-9_]{1,16}")) throw new IllegalArgumentException("Invalid player name");
                        boolean changed = args[1].equalsIgnoreCase("add") ? profiles.friends().add(args[2]) : profiles.friends().remove(args[2]);
                        output.accept(changed ? "Friend list updated." : "Friend list unchanged.");
                    }
                    default -> throw new IllegalArgumentException("Usage: .friend add/remove/list [name]");
                }
            }
            case "config" -> {
                require(args, 2, ".config save/load/list/delete [name]");
                if (args[1].equalsIgnoreCase("list")) { output.accept("Profiles: " + String.join(", ", profiles.list())); break; }
                require(args, 3, ".config save/load/delete <name>");
                switch (args[1].toLowerCase(java.util.Locale.ROOT)) {
                    case "save" -> profiles.save(args[2]);
                    case "load" -> profiles.load(args[2]);
                    case "delete" -> profiles.delete(args[2]);
                    default -> throw new IllegalArgumentException("Usage: .config save/load/list/delete [name]");
                }
                output.accept("Profile " + args[1] + ": " + args[2]);
            }
            default -> output.accept("Unknown command. Use .help.");
        }
    }
}
