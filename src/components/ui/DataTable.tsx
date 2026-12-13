import type { Key, ReactNode } from 'react';
import styles from './DataTable.module.css';

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Plain-text header, used as the cell label when rows stack on phones. Defaults to `header` if it is a string. */
  label?: string;
  cell: (row: T) => ReactNode;
  /** `mono` for IDs and codes, `num` for right-aligned tabular figures. */
  kind?: 'text' | 'mono' | 'num';
  /** Make this column the row header (<th scope="row">). Use for the first identifying column. */
  rowHeader?: boolean;
  /** CSS width, e.g. "6rem". */
  width?: string;
}

export interface DataTableProps<T> {
  caption: ReactNode;
  /** Keep the caption for screen readers only. */
  captionHidden?: boolean;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => Key;
  /** Accent rows, e.g. rules that fire for the current answers. */
  isHighlighted?: (row: T) => boolean;
  /** Below 600px rows become label/value blocks. Default true. */
  stackOnPhone?: boolean;
  /** Text when there are no rows. */
  empty?: ReactNode;
  className?: string;
}

export function DataTable<T>({
  caption,
  captionHidden,
  columns,
  rows,
  rowKey,
  isHighlighted,
  stackOnPhone = true,
  empty = 'Nothing to show.',
  className,
}: DataTableProps<T>) {
  return (
    <div className={[styles.wrap, stackOnPhone ? styles.stack : '', className].filter(Boolean).join(' ')}>
      <table className={styles.table}>
        <caption className={captionHidden ? 'visually-hidden' : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={styles[c.kind ?? 'text']} style={c.width ? { width: c.width } : undefined}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={styles.empty}>
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className={isHighlighted?.(row) ? styles.hl : undefined}>
                {columns.map((c) => {
                  const label = c.label ?? (typeof c.header === 'string' ? c.header : undefined);
                  const Cell = c.rowHeader ? 'th' : 'td';
                  return (
                    <Cell
                      key={c.key}
                      scope={c.rowHeader ? 'row' : undefined}
                      data-label={label}
                      className={styles[c.kind ?? 'text']}
                    >
                      {c.cell(row)}
                    </Cell>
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
