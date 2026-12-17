package com.lunyx.client.event;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.function.Consumer;

/** A client-thread event bus. Each subscription is owned so toggling can remove it. */
public final class EventBus {
    private final List<Subscription<?>> listeners = new ArrayList<>();

    public <T> void subscribe(Object owner, Class<T> type, Consumer<T> listener) {
        listeners.add(new Subscription<>(Objects.requireNonNull(owner), Objects.requireNonNull(type), Objects.requireNonNull(listener)));
    }

    public void unsubscribe(Object owner) {
        listeners.removeIf(subscription -> subscription.owner() == owner);
    }

    public <T> void post(T event) {
        // Snapshot lets a listener toggle a module while an event is being delivered.
        for (Subscription<?> subscription : List.copyOf(listeners)) {
            if (subscription.type().isInstance(event)) subscription.dispatch(event);
        }
    }

    private record Subscription<T>(Object owner, Class<T> type, Consumer<T> consumer) {
        void dispatch(Object event) { consumer.accept(type.cast(event)); }
    }
}
