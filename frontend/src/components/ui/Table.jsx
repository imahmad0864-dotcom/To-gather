import { cn } from '../../lib/cn.js';

const ALIGN = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

/**
 * Table — semantic, dense data table that scrolls horizontally on narrow screens.
 *
 * - Renders `<table>` with a `<caption>` (visually hidden when `caption` is hidden but
 *   always present for screen readers so the table is named).
 * - The scroll container is keyboard-focusable so keyboard-only users can scroll it.
 * - `columns[].render(row)` formats cells; numeric columns get tabular numerals and
 *   right alignment. No values are invented here — rows come from the API.
 *
 * @param {{
 *   columns: Array<{key: string, header: string, align?: 'left'|'right'|'center', numeric?: boolean, render?: (row: any) => any, className?: string}>,
 *   rows: Array<any>,
 *   getRowKey?: (row: any, index: number) => string|number,
 *   caption?: string,
 *   emptyMessage?: string,
 *   dense?: boolean,
 *   className?: string,
 * }} props
 */
export function Table({
  columns = [],
  rows = [],
  getRowKey,
  caption = 'Data table',
  emptyMessage = 'No records to display.',
  dense = false,
  className,
}) {
  const cellPadding = dense ? 'px-2 py-1.5' : 'px-3 py-2.5';

  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={cn(
        'w-full overflow-x-auto rounded-lg border border-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish',
        className,
      )}
    >
      <table className="w-full min-w-[38rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  cellPadding,
                  'whitespace-nowrap text-[11px] font-medium uppercase tracking-wider text-muted',
                  ALIGN[column.align] || (column.numeric ? ALIGN.right : ALIGN.left),
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(columns.length, 1)} className={cn(cellPadding, 'text-muted')}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={getRowKey ? getRowKey(row, index) : (row.id ?? index)}
                className="border-b border-line last:border-b-0 hover:bg-rowhover"
              >
                {columns.map((column) => {
                  const content = column.render ? column.render(row) : row[column.key];
                  return (
                    <td
                      key={column.key}
                      className={cn(
                        cellPadding,
                        'align-top text-ink',
                        column.numeric && 'tg-tabular',
                        ALIGN[column.align] || (column.numeric ? ALIGN.right : ALIGN.left),
                        column.className,
                      )}
                    >
                      {content ?? '—'}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
