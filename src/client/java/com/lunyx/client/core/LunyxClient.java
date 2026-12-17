package com.lunyx.client.core;

import com.lunyx.client.event.EventBus;
import com.lunyx.client.event.TickEvent;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.module.movement.Sprint;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;

public final class LunyxClient implements ClientModInitializer {
    private final EventBus events = new EventBus();
    private final ModuleManager modules = new ModuleManager();
    @Override public void onInitializeClient() {
        modules.register(new Sprint(events, LunyxClient::notifyPlayer));
        ClientTickEvents.END_CLIENT_TICK.register(client -> events.post(new TickEvent(client)));
    }
    private static void notifyPlayer(String text) {
        var player = Minecraft.getInstance().player;
        if (player != null) player.displayClientMessage(Component.literal("[Lunyx] " + text), false);
    }
}
