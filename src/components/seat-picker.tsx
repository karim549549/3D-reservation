import type { Table } from "@/lib/venue";

const side = (dx: number, dy: number, bar: boolean) => {
  if (bar) return dy > 0 ? "left stool" : "right stool";
  return `${dy > 0 ? "left" : "right"} side, ${dx > 0 ? "nearer to" : "further from"} the river`;
};

/** A plan of one table as the guest sees it, river at the top, with a button on each chair. */
export function SeatPicker({ table, seatIndex, onSeat }: { table: Table; seatIndex: number; onSeat: (index: number) => void }) {
  const bar = table.zone === "bar";
  return (
    <div className="seat-plan" role="group" aria-label={`Seats at table ${table.id}, river at the top`} data-bar={bar}>
      <span className="seat-river" aria-hidden="true">River</span>
      <span className="seat-table" aria-hidden="true">{bar ? "Counter" : table.id}</span>
      {table.looks.map((look, i) => {
        const dx = look.position[0] - table.x;
        const dy = -look.position[2] - table.y;
        const label = `Seat ${i + 1}: ${side(dx, dy, bar)}`;
        return (
          <button
            key={look.key} type="button" aria-label={label} title={label} aria-pressed={i === seatIndex} onClick={() => onSeat(i)}
            style={{ gridColumn: dy > 0 ? 1 : 3, gridRow: bar || dx < 0 ? 3 : 2 }}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}
