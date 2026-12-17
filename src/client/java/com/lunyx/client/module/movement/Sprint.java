package com.lunyx.client.module.movement;

import com.lunyx.client.event.EventBus;
import com.lunyx.client.event.TickEvent;
import com.lunyx.client.module.Category;
import com.lunyx.client.module.Module;
import com.lunyx.client.setting.BooleanSetting;
import java.util.function.Consumer;

public final class Sprint extends Module {
    private final BooleanSetting stopOnSneak = add(new BooleanSetting("StopOnSneak", true));
    public Sprint(EventBus bus, Consumer<String> notify) { super("Sprint", "Sprints while moving forward.", Category.MOVEMENT, bus, notify); }
    @Override protected void onEnable() {
        listen(TickEvent.class, event -> {
            var client = event.client();
            if (client.player != null && client.level != null && client.options.keyUp.isDown()
                    && (!stopOnSneak.get() || !client.player.isShiftKeyDown())) {
                client.player.setSprinting(true);
            }
        });
    }
    @Override protected void onDisable() {
        var player = net.minecraft.client.Minecraft.getInstance().player;
        if (player != null) player.setSprinting(false);
    }
}
