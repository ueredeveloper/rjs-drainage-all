import React from 'react';
import { Box, Chip, Tooltip, Typography } from '@mui/material';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';

/**
 * Aviso de que a coordenada está dentro de uma ou mais áreas de restrição de
 * outorga. Só informa: não bloqueia buscas nem cálculos.
 * O selo pisca em vermelho; passando o mouse (ou tocando), mostra os detalhes.
 *
 * @param {{ areas: Array<object> }} props - Áreas devolvidas por
 *        GET /restriction-areas/find-by-point (com "distancia" em metros).
 */
export default function RestrictionAreaAlert({ areas }) {
  if (!areas?.length) return null;

  const details = (
    <Box sx={{ p: 0.5 }}>
      {areas.map(a => (
        <Box key={a.id} sx={{ '&:not(:last-of-type)': { mb: 1, pb: 1, borderBottom: '1px solid rgba(255,255,255,0.25)' } }}>
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700 }}>
            {a.numeroProcesso}
          </Typography>
          <Typography sx={{ fontSize: '0.68rem' }}>
            {a.tipoRestricao?.descricao} · {a.atividadeRestrita?.descricao}
          </Typography>
          <Typography sx={{ fontSize: '0.68rem' }}>
            Contaminante: {a.contaminante ?? 'Não se aplica'}
          </Typography>
          {a.origemNotificacao && (
            <Typography sx={{ fontSize: '0.68rem' }}>Notificação: {a.origemNotificacao}</Typography>
          )}
          <Typography sx={{ fontSize: '0.68rem' }}>
            A {Number(a.distancia).toLocaleString('pt-BR')} m do centro (raio de {Number(a.raio).toLocaleString('pt-BR')} m)
          </Typography>
        </Box>
      ))}
    </Box>
  );

  const label = areas.length === 1
    ? `Área de restrição · ${areas[0].numeroProcesso}`
    : `Área de restrição · ${areas.length} áreas`;

  return (
    <Box
      id="nd-restriction-alert"
      role="alert"
      sx={{ display: 'flex', justifyContent: 'center', px: 1, py: 0.5, borderBottom: '1px solid #ffcdd2', bgcolor: '#fff5f5', flexShrink: 0 }}
    >
      <Tooltip title={details} arrow placement="bottom" enterTouchDelay={0}>
        <Chip
          icon={<ReportProblemIcon />}
          label={label}
          color="error"
          size="small"
          sx={{
            fontWeight: 700,
            fontSize: '0.7rem',
            letterSpacing: 0.3,
            cursor: 'help',
            maxWidth: '100%',
            animation: 'ndRestrictionBlink 1.1s ease-in-out infinite',
            '@keyframes ndRestrictionBlink': {
              '0%, 100%': { opacity: 1, boxShadow: '0 0 0 0 rgba(211,47,47,0.55)' },
              '50%':      { opacity: 0.35, boxShadow: '0 0 0 4px rgba(211,47,47,0)' },
            },
            // Respeita quem pediu menos animação no sistema operacional
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        />
      </Tooltip>
    </Box>
  );
}
