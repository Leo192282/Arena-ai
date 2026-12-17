package com.lunyx.client;

import com.lunyx.client.event.EventBus;
import com.lunyx.client.module.Category;
import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.setting.BooleanSetting;
import com.lunyx.client.setting.NumberSetting;
import com.lunyx.client.config.Profiles;
import com.lunyx.client.command.Commands;
import java.nio.file.Path;
import java.util.ArrayList;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class FoundationTest {
    static final class Example extends Module {
        int count;
        final BooleanSetting option = add(new BooleanSetting("Option", false));
        Example(EventBus bus) { super("Example", "test", Category.MISC, bus, ignored -> {}); }
        @Override protected void onEnable() { listen(String.class, ignored -> count++); }
        @Override protected void onDisable() { count = 0; }
    }
    @Test void subscriptionsFollowToggles() {
        EventBus bus = new EventBus();
        Example module = new Example(bus);
        bus.post("first"); assertEquals(0, module.count);
        module.setEnabled(true); bus.post("second"); assertEquals(1, module.count);
        module.setEnabled(false); bus.post("third"); assertEquals(0, module.count);
        module.setEnabled(true); bus.post("fourth"); assertEquals(1, module.count);
    }
    @Test void numberAndVisibility() {
        BooleanSetting parent = new BooleanSetting("Parent", false);
        NumberSetting number = new NumberSetting("Number", 0, 0, 10, 0.5, parent::get);
        assertFalse(number.visible());
        parent.set(true); assertTrue(number.visible());
        number.set(4.74); assertEquals(4.5, number.get());
        number.set(99.0); assertEquals(10.0, number.get());
        assertThrows(IllegalArgumentException.class, () -> number.set(Double.NaN));
    }
    @Test void profilesAndCommands(@TempDir Path path) throws Exception {
        EventBus bus = new EventBus();
        ModuleManager manager = new ModuleManager();
        Example module = new Example(bus);
        manager.register(module);
        Profiles profiles = new Profiles(path, manager);
        var messages = new ArrayList<String>();
        Commands commands = new Commands(manager, profiles, messages::add);
        assertTrue(commands.allowChat("hello"));
        assertFalse(commands.allowChat(".toggle Example"));
        assertFalse(commands.allowChat(".set Example Option true"));
        profiles.friends().add("Alex");
        profiles.save("default");
        module.setEnabled(false); module.option.set(false); profiles.friends().clear();
        profiles.load("default");
        assertTrue(module.enabled()); assertTrue(module.option.get()); assertTrue(profiles.friends().contains("alex"));
        assertThrows(IllegalArgumentException.class, () -> profiles.save("../escape"));
    }
}
