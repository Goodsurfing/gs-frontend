"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";

/** Упирается ли лента прокрутки в начало / конец — для неактивных стрелок. */
export function useScrollEdges(ref: RefObject<HTMLElement | null>) {
    const [edges, setEdges] = useState({ start: true, end: false });

    const update = useCallback(() => {
        const node = ref.current;
        if (!node) return;
        setEdges({
            start: node.scrollLeft <= 1,
            end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 1,
        });
    }, [ref]);

    useEffect(() => {
        const node = ref.current;
        if (!node) return;
        update();
        node.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        // Лента могла отрисоваться скрытой (свёрнутый блок, display: none) — тогда ширины
        // нулевые и обе стрелки «упираются». Пересчитать, когда у ленты появится размер.
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
        observer?.observe(node);
        return () => {
            node.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
            observer?.disconnect();
        };
    }, [ref, update]);

    return edges;
}
