import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PaginationControls({ page, totalPages, totalElements, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination-controls" aria-label="Paginación">
      <span>{totalElements} resultados · Página {page + 1} de {totalPages}</span>
      <div>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 0}
          aria-label="Página anterior"
        >
          <ChevronLeft size={15} /> Anterior
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
          aria-label="Página siguiente"
        >
          Siguiente <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}
