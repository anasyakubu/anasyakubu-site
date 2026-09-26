import type { ReactNode } from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

export function SortableRow({ id, children }: { id: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 rounded-md border border-zinc-200 bg-white ${isDragging ? "z-10 shadow-lg" : ""}`}>
      <button {...attributes} {...listeners} aria-label="Drag to reorder" className="cursor-grab touch-none p-3 text-zinc-400 hover:text-zinc-600"><GripVertical size={16} /></button>
      <div className="min-w-0 flex-1 py-2 pr-3">{children}</div>
    </div>
  );
}

export function SortableList<T>({ items, getId, onReorder, renderItem }: { items: T[]; getId: (item: T, index: number) => string; onReorder: (next: T[]) => void; renderItem: (item: T, index: number) => ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = items.map(getId);
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(items, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">{items.map((item, i) => <SortableRow key={ids[i]} id={ids[i]}>{renderItem(item, i)}</SortableRow>)}</div>
      </SortableContext>
    </DndContext>
  );
}
