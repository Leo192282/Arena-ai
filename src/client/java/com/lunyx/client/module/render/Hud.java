package com.lunyx.client.module.render;

import com.lunyx.client.event.EventBus;
import com.lunyx.client.module.Category;
import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.setting.BooleanSetting;
import com.lunyx.client.setting.ColorSetting;
import java.util.Comparator;
import java.util.Locale;
import java.util.function.Consumer;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.resources.Identifier;

/** Basic HUD overlay; positions and the editor are not yet implemented. */
public final class Hud extends Module {
    private static final Identifier ID = Identifier.fromNamespaceAndPath("lunyx", "hud");
    private final ModuleManager modules;
    private final BooleanSetting watermark = add(new BooleanSetting("Watermark", true));
    private final BooleanSetting arrayList = add(new BooleanSetting("ArrayList", true));
    private final BooleanSetting coordinates = add(new BooleanSetting("Coordinates", true));
    private final ColorSetting accent = add(new ColorSetting("Accent", 0xFF8A8AFF, () -> true));

    public Hud(EventBus events, ModuleManager modules, Consumer<String> notify) {
        super("HUD", "Displays client information on screen.", Category.RENDER, events, notify);
        this.modules = modules;
    }
    @Override protected void onEnable() { HudElementRegistry.attachElementBefore(VanillaHudElements.CHAT, ID, this::render); }
    @Override protected void onDisable() { HudElementRegistry.removeElement(ID); }
    private void render(GuiGraphicsExtractor graphics) {
        Minecraft client = Minecraft.getInstance();
        if (client.player == null || client.level == null) return;
        if (watermark.get()) graphics.text(client.font, "Lunyx", 5, 5, accent.get());
        if (coordinates.get()) {
            String pos = String.format(Locale.ROOT, "XYZ %.1f  %.1f  %.1f", client.player.getX(), client.player.getY(), client.player.getZ());
            graphics.text(client.font, pos, 5, graphics.guiHeight() - 14, 0xFFFFFFFF);
        }
        if (arrayList.get()) {
            int y = 5;
            var sorted = modules.all().stream().filter(Module::enabled)
                    .sorted(Comparator.comparingInt((Module m) -> client.font.width(m.name())).reversed()).toList();
            for (Module module : sorted) {
                graphics.text(client.font, module.name(), graphics.guiWidth() - client.font.width(module.name()) - 5, y, accent.get());
                y += 10;
            }
        }
    }
}
