package com.lunyx.client.core;

import com.lunyx.client.command.Commands;
import com.lunyx.client.config.Profiles;
import com.lunyx.client.event.EventBus;
import com.lunyx.client.event.TickEvent;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.module.movement.Sprint;
import com.lunyx.client.module.render.Hud;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.message.v1.ClientSendMessageEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class LunyxClient implements ClientModInitializer {
    private static final Logger LOG = LoggerFactory.getLogger("Lunyx");
    private final EventBus events = new EventBus();
    private final ModuleManager modules = new ModuleManager();
    @Override public void onInitializeClient() {
        modules.register(new Sprint(events, LunyxClient::notifyPlayer));
        modules.register(new Hud(events, modules, LunyxClient::notifyPlayer));
        Profiles profiles = new Profiles(FabricLoader.getInstance().getGameDir(), modules);
        Commands commands = new Commands(modules, profiles, LunyxClient::notifyPlayer);
        try { if (profiles.exists("default")) profiles.load("default"); }
        catch (Exception e) { LOG.error("Could not load default profile", e); }
        ClientSendMessageEvents.ALLOW_CHAT.register(commands::allowChat);
        ModuleKeys keys = new ModuleKeys(modules);
        ClientLifecycleEvents.CLIENT_STARTED.register(keys::repairLegacyMappings);
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            keys.tick(client);
            events.post(new TickEvent(client));
        });
        ClientLifecycleEvents.CLIENT_STOPPING.register(client -> {
            try { profiles.save("default"); }
            catch (Exception e) { LOG.error("Could not save default profile", e); }
        });
    }
    private static void notifyPlayer(String text) {
        var player = Minecraft.getInstance().player;
        if (player != null) player.sendSystemMessage(Component.literal("[Lunyx] " + text));
        else LOG.info(text);
    }
}
