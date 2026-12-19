package com.lunyx.clear;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.bukkit.Bukkit;
import org.bukkit.World;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabCompleter;
import org.bukkit.entity.Entity;
import org.bukkit.entity.Item;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.plugin.java.JavaPlugin;

public final class LeoClearLag extends JavaPlugin implements CommandExecutor, TabCompleter {
    private Settings settings;
    private int remaining;
    private final Map<String, Long> confirmations = new HashMap<>();
    private static final String PREFIX = "§8[§6LeoClearLag§8] §r";

    @Override public void onEnable() {
        saveDefaultConfig();
        try { settings = Settings.load(getConfig()); }
        catch (IllegalArgumentException e) { getLogger().severe("Konfigurasi tidak valid: " + e.getMessage()); getServer().getPluginManager().disablePlugin(this); return; }
        remaining = settings.interval();
        var command = getCommand("leoclearlag");
        if (command == null) { getLogger().severe("Command tidak terdaftar"); getServer().getPluginManager().disablePlugin(this); return; }
        command.setExecutor(this); command.setTabCompleter(this);
        getServer().getScheduler().runTaskTimer(this, this::tick, 20L, 20L);
        getLogger().info("LeoClearLag aktif. Hanya item dalam allowlist yang memenuhi syarat akan dihapus.");
    }
    private void tick() {
        if (!settings.autoEnabled()) return;
        remaining--;
        if (remaining > 0 && settings.warnings().contains(remaining)) {
            Bukkit.broadcastMessage(PREFIX + "§eItem tertentu yang sudah lama akan dibersihkan dalam " + remaining + " detik.");
        }
        if (remaining <= 0) { clear(true); remaining = settings.interval(); }
    }
    private int clear(boolean automatic) {
        int entities = 0;
        for (World world : Bukkit.getWorlds()) {
            if (!settings.allowsWorld(world.getName())) continue;
            for (Entity entity : world.getEntities()) {
                if (!(entity instanceof Item item) || !item.isValid() || item.isDead()) continue;
                ItemStack stack = item.getItemStack();
                if (item.getCustomName() != null) continue;
                if (settings.eligible(stack.getType(), stack.hasItemMeta(), item.getTicksLived())) {
                    item.remove(); entities++;
                }
            }
        }
        String message = "§aPembersihan " + (automatic ? "otomatis" : "manual") + " selesai: " + entities + " entitas item dihapus.";
        Bukkit.broadcastMessage(PREFIX + message);
        getLogger().info("Pembersihan " + (automatic ? "otomatis" : "manual") + ": " + entities + " entitas item.");
        return entities;
    }
    private static String senderKey(CommandSender sender) {
        return sender instanceof Player player ? player.getUniqueId().toString() : "console:" + sender.getName();
    }
    @Override public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("leoclearlag.admin")) { sender.sendMessage(PREFIX + "§cTidak punya izin."); return true; }
        if (args.length > 1) { sender.sendMessage(PREFIX + "§e/" + label + " [status|clear|confirm|cancel|reload]"); return true; }
        String sub = args.length == 0 ? "status" : args[0].toLowerCase(Locale.ROOT);
        String key = senderKey(sender);
        switch (sub) {
            case "status" -> sender.sendMessage(PREFIX + "§fOtomatis: " + (settings.autoEnabled() ? "aktif; berikutnya dalam " + remaining + " detik server" : "nonaktif") + "; umur minimum: " + settings.minAge() + " detik; material: " + settings.materials().size());
            case "clear" -> { confirmations.put(key, System.nanoTime() + 30_000_000_000L); sender.sendMessage(PREFIX + "§eIni menghapus item yang cocok tanpa countdown. Ketik /" + label + " confirm dalam 30 detik untuk melanjutkan."); }
            case "confirm" -> { Long deadline = confirmations.remove(key); if (deadline == null || System.nanoTime() - deadline > 0) sender.sendMessage(PREFIX + "§cKonfirmasi tidak ada atau kedaluwarsa. Gunakan /" + label + " clear."); else { clear(false); remaining = settings.interval(); } }
            case "cancel" -> { confirmations.remove(key); sender.sendMessage(PREFIX + "§7Konfirmasi dibatalkan."); }
            case "reload" -> reloadSettings(sender);
            default -> sender.sendMessage(PREFIX + "§e/" + label + " [status|clear|confirm|cancel|reload]");
        }
        return true;
    }
    private void reloadSettings(CommandSender sender) {
        try {
            // Load into a fresh object so a bad file cannot replace the active settings.
            var fresh = org.bukkit.configuration.file.YamlConfiguration.loadConfiguration(new java.io.File(getDataFolder(), "config.yml"));
            Settings next = Settings.load(fresh);
            settings = next; remaining = settings.interval(); confirmations.clear();
            sender.sendMessage(PREFIX + "§aKonfigurasi dimuat ulang; timer di-reset.");
        } catch (IllegalArgumentException e) { sender.sendMessage(PREFIX + "§cKonfigurasi tidak valid; pengaturan lama tetap aktif: " + e.getMessage()); }
    }
    @Override public List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        if (!sender.hasPermission("leoclearlag.admin") || args.length != 1) return List.of();
        return List.of("status", "clear", "confirm", "cancel", "reload").stream().filter(s -> s.startsWith(args[0].toLowerCase(Locale.ROOT))).toList();
    }
}
