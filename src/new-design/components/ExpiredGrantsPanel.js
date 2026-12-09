import React, { useState, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  CircularProgress,
  Pagination,
  Divider,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FormatColorResetIcon from '@mui/icons-material/FormatColorReset';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { findExpiredGrants } from '../../services/expired-grants';

const PANEL_UI_FONT_SIZE = 12;
const PAGE_SIZE = 30;

// Ordem dos acordeons; "tipo" é o valor aceito pelo backend
const GRANT_TYPES = [
  { tipo: 'superficial',          label: 'Superficial' },
  { tipo: 'subterranea',          label: 'Subterrânea' },
  { tipo: 'barragem',             label: 'Barragem' },
  { tipo: 'lancamento_pluviais',  label: 'Lançamento de águas pluviais' },
  { tipo: 'lancamento_efluentes', label: 'Lançamento de efluentes' },
];

const EMPTY_STATE = { loaded: false, loading: false, error: null, page: 1, total: 0, totalPages: 0, rows: [] };

/** Formata a data de vencimento (gravada como meia-noite UTC) sem deslocar o dia. */
function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return isNaN(date) ? '—' : date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function formatCoord(value) {
  const n = parseFloat(value);
  return isNaN(n) ? '—' : n.toFixed(6);
}

function GrantRow({ row }) {
  return (
    <Box sx={{ py: 0.8 }}>
      <Typography sx={{ fontWeight: 700, fontSize: '0.92em', color: '#003566', lineHeight: 1.3 }}>
        {row.us_nome || '—'}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1, rowGap: 0.2, mt: 0.4, fontSize: '0.85em', color: '#37474f' }}>
        <Box component="span" sx={{ color: '#78909c' }}>CPF/CNPJ</Box><span>{row.us_cpf_cnpj || '—'}</span>
        <Box component="span" sx={{ color: '#78909c' }}>Processo</Box><span>{row.int_processo || '—'}</span>
        <Box component="span" sx={{ color: '#78909c' }}>Nº do ato</Box><span>{row.int_num_ato || '—'}</span>
        <Box component="span" sx={{ color: '#78909c' }}>Vencimento</Box>
        <Box component="span" sx={{ color: row.int_data_vencimento ? '#c62828' : '#78909c', fontWeight: row.int_data_vencimento ? 600 : 400 }}>
          {row.int_data_vencimento ? formatDate(row.int_data_vencimento) : 'Sem data'}
        </Box>
        <Box component="span" sx={{ color: '#78909c' }}>Lat / Long</Box>
        <span>{formatCoord(row.int_latitude)} / {formatCoord(row.int_longitude)}</span>
      </Box>
    </Box>
  );
}

/**
 * Painel lateral (direita) com as outorgas vencidas, separadas por tipo em acordeons.
 * Cada tipo é buscado ao abrir o acordeon e paginado no backend.
 */
export default function ExpiredGrantsPanel({ open, onClose }) {
  const [expanded, setExpanded] = useState(null);
  const [byType, setByType] = useState(() =>
    Object.fromEntries(GRANT_TYPES.map(({ tipo }) => [tipo, EMPTY_STATE]))
  );
  // Último pedido de cada tipo: descarta respostas antigas quando o usuário troca de página rápido
  const requestIds = useRef({});

  const loadPage = useCallback(async (tipo, page) => {
    const requestId = (requestIds.current[tipo] || 0) + 1;
    requestIds.current[tipo] = requestId;

    setByType(prev => ({ ...prev, [tipo]: { ...prev[tipo], loading: true, error: null, page } }));

    try {
      const result = await findExpiredGrants(tipo, page, PAGE_SIZE);
      if (requestIds.current[tipo] !== requestId) return;
      setByType(prev => ({
        ...prev,
        [tipo]: {
          loaded: true,
          loading: false,
          error: null,
          page,
          total: result.total,
          totalPages: result.total_paginas,
          rows: result.dados || [],
        },
      }));
    } catch (err) {
      if (requestIds.current[tipo] !== requestId) return;
      setByType(prev => ({ ...prev, [tipo]: { ...prev[tipo], loading: false, error: err.message } }));
    }
  }, []);

  const handleToggle = (tipo) => (_, isExpanded) => {
    setExpanded(isExpanded ? tipo : null);
    const state = byType[tipo];
    if (isExpanded && !state.loaded && !state.loading) loadPage(tipo, 1);
  };

  return (
    <>
      {/* Overlay */}
      <Box
        onClick={onClose}
        sx={{
          position: 'fixed',
          inset: 0,
          bgcolor: 'rgba(0, 0, 0, 0.45)',
          zIndex: 1400,
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'opacity 0.3s ease',
        }}
      />

      {/* Painel */}
      <Box
        role="dialog"
        aria-label="Outorgas vencidas"
        sx={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: { xs: '100%', sm: 420 },
          maxWidth: '100vw',
          bgcolor: '#fff',
          boxShadow: '-4px 0 24px rgba(0, 0, 0, 0.18)',
          zIndex: 1500,
          display: 'flex',
          flexDirection: 'column',
          fontSize: `${PANEL_UI_FONT_SIZE}px`,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.32s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Cabeçalho */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1, bgcolor: '#003566', color: '#fff', flexShrink: 0 }}>
          <FormatColorResetIcon sx={{ fontSize: '1.15em', color: '#48cae4' }} />
          <Typography sx={{ flex: 1, fontWeight: 700, fontSize: '1em', letterSpacing: 0.3 }}>
            Outorgas vencidas
          </Typography>
          <IconButton
            onClick={onClose}
            size="small"
            aria-label="Fechar outorgas vencidas"
            sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' } }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Acordeons */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 1 }}>
          <Typography sx={{ fontSize: '0.85em', color: '#546e7a', px: 0.5, pb: 1, lineHeight: 1.45 }}>
            Vencidas até hoje, incluindo outorgas sem data de vencimento.
          </Typography>

          {GRANT_TYPES.map(({ tipo, label }) => {
            const state = byType[tipo];
            return (
              <Accordion
                key={tipo}
                expanded={expanded === tipo}
                onChange={handleToggle(tipo)}
                disableGutters
                TransitionProps={{ unmountOnExit: true }}
                sx={{ fontSize: '1em', '&:before': { display: 'none' }, border: '1px solid #e0e0e0', mb: 0.8, borderRadius: '6px !important', boxShadow: 'none' }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon fontSize="small" />} sx={{ minHeight: 40, '& .MuiAccordionSummary-content': { my: 0.8, alignItems: 'center', gap: 1 } }}>
                  <Typography sx={{ flex: 1, fontWeight: 600, fontSize: '0.95em', color: '#1565c0' }}>{label}</Typography>
                  {state.loaded && (
                    <Chip label={state.total} size="small" sx={{ height: 18, fontSize: '0.75em', bgcolor: '#ffebee', color: '#c62828', fontWeight: 700 }} />
                  )}
                </AccordionSummary>

                <AccordionDetails sx={{ pt: 0, px: 1.5, pb: 1.5 }}>
                  {state.error && (
                    <Typography sx={{ color: '#c62828', fontSize: '0.85em', py: 1 }}>
                      {state.error}.{' '}
                      <Box component="span" onClick={() => loadPage(tipo, state.page)} sx={{ textDecoration: 'underline', cursor: 'pointer' }}>
                        Tentar novamente
                      </Box>
                    </Typography>
                  )}

                  {state.loading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                      <CircularProgress size={22} />
                    </Box>
                  )}

                  {!state.loading && !state.error && state.loaded && state.rows.length === 0 && (
                    <Typography sx={{ color: '#78909c', fontSize: '0.85em', py: 1 }}>
                      Nenhuma outorga vencida.
                    </Typography>
                  )}

                  {!state.loading && state.rows.map((row, i) => (
                    <React.Fragment key={row.int_id ?? i}>
                      {i > 0 && <Divider />}
                      <GrantRow row={row} />
                    </React.Fragment>
                  ))}

                  {state.totalPages > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
                      <Pagination
                        size="small"
                        count={state.totalPages}
                        page={state.page}
                        disabled={state.loading}
                        onChange={(_, page) => loadPage(tipo, page)}
                        siblingCount={0}
                      />
                    </Box>
                  )}
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Box>
      </Box>
    </>
  );
}
