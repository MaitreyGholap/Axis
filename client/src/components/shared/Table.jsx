import { CaretDown, CaretUp, ArrowsDownUp } from '@phosphor-icons/react';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';

export const Table = ({ 
  columns, 
  data, 
  onRowClick, 
  loading = false, 
  sortColumn, 
  sortDirection, 
  onSort,
  emptyMessage = "No data found"
}) => {
  
  if (loading) {
    return (
      <div className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="grid border-b border-zinc-800 bg-zinc-950/50" style={{ gridTemplateColumns: columns.map(c => c.width || '1fr').join(' ') }}>
          {columns.map((c, i) => (
            <div key={i} className="px-6 py-4"><Skeleton className="h-4 w-20" /></div>
          ))}
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={`sk-${i}`} className="grid border-b border-zinc-800 last:border-0" style={{ gridTemplateColumns: columns.map(c => c.width || '1fr').join(' ') }}>
            {columns.map((c, j) => (
              <div key={`skc-${j}`} className="px-6 py-4"><Skeleton className="h-4 w-full" /></div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title="No Records" message={emptyMessage} />;
  }

  return (
    <div className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden text-sm">
      {/* Header */}
      <div className="grid border-b border-zinc-800 bg-zinc-950/50 text-zinc-400 font-medium text-xs uppercase tracking-wider" 
           style={{ gridTemplateColumns: columns.map(c => c.width || '1fr').join(' ') }}>
        {columns.map((column, idx) => (
          <div 
            key={idx} 
            className={`px-6 py-4 flex items-center gap-2 ${column.sortable ? 'cursor-pointer hover:text-zinc-200 transition-colors select-none' : ''}`}
            onClick={() => column.sortable && onSort && onSort(column.key)}
          >
            <span>{column.header}</span>
            {column.sortable && (
              <span className="text-zinc-600">
                {sortColumn === column.key ? (
                  sortDirection === 'asc' ? <CaretUp size={14} className="text-amber-500" /> : <CaretDown size={14} className="text-amber-500" />
                ) : (
                  <ArrowsDownUp size={14} />
                )}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Body */}
      <div className="divide-y divide-zinc-800/50">
        {data.map((row, rowIndex) => (
          <div 
            key={row.id || rowIndex} 
            onClick={() => onRowClick && onRowClick(row)}
            className={`grid transition-colors ${onRowClick ? 'cursor-pointer hover:bg-zinc-800/50' : ''}`}
            style={{ gridTemplateColumns: columns.map(c => c.width || '1fr').join(' ') }}
          >
            {columns.map((column, colIndex) => (
              <div key={`${rowIndex}-${colIndex}`} className="px-6 py-4 flex items-center text-zinc-300">
                {column.render ? column.render(row) : row[column.key]}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
