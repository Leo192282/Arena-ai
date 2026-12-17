package com.lunyx.client.module;

import com.lunyx.client.event.EventBus;
import com.lunyx.client.setting.Setting;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.function.Consumer;

public abstract class Module {
    private final String name, description;
    private final Category category;
    private final EventBus bus;
    private final Consumer<String> notify;
    private final List<Setting<?>> settings = new ArrayList<>();
    private boolean enabled;
    private int key = -1;

    protected Module(String name, String description, Category category, EventBus bus, Consumer<String> notify) {
        this.name = name; this.description = description; this.category = category; this.bus = bus; this.notify = notify;
    }
    public String name() { return name; }
    public String description() { return description; }
    public Category category() { return category; }
    public boolean enabled() { return enabled; }
    public int key() { return key; }
    public void key(int key) { if (key < -1) throw new IllegalArgumentException("Invalid key"); this.key = key; }
    public List<Setting<?>> settings() { return Collections.unmodifiableList(settings); }
    protected <T extends Setting<?>> T add(T setting) { settings.add(setting); return setting; }
    protected <T> void listen(Class<T> event, Consumer<T> listener) { bus.subscribe(this, event, listener); }
    protected abstract void onEnable();
    protected abstract void onDisable();
    public final void toggle() { setEnabled(!enabled); }
    public final void setEnabled(boolean active) {
        if (enabled == active) return;
        if (active) {
            enabled = true;
            try { onEnable(); } catch (RuntimeException e) { bus.unsubscribe(this); enabled = false; throw e; }
        } else {
            enabled = false;
            bus.unsubscribe(this);
            onDisable();
        }
        notify.accept(name + (active ? " enabled" : " disabled"));
    }
}
