package com.lunyx.client.module;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

public final class ModuleManager {
    private final List<Module> modules = new ArrayList<>();
    public void register(Module module) {
        if (find(module.name()).isPresent()) throw new IllegalArgumentException("Duplicate module: " + module.name());
        modules.add(module);
    }
    public List<Module> all() { return Collections.unmodifiableList(modules); }
    public Optional<Module> find(String name) { return modules.stream().filter(module -> module.name().equalsIgnoreCase(name)).findFirst(); }
    public void disableAll() { modules.forEach(module -> module.setEnabled(false)); }
}
