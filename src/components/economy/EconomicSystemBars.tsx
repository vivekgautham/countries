import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Box, Chip, Paper, Stack, Tooltip, Typography } from "@mui/material";
import React from "react";
import { EconomicSystemInfo } from "../../types/country";
import { getDegreeLabel } from "../../utils/economicSystemUtils";

interface EconomicSystemBarsProps {
  economicSystem?: EconomicSystemInfo;
}

interface SystemBarItem {
  id: "capitalism" | "socialism" | "communism";
  label: string;
  score: number;
  color: string;
  gradient: string;
  bgTrack: string;
  tooltip: string;
}

export const EconomicSystemBars: React.FC<EconomicSystemBarsProps> = ({
  economicSystem,
}) => {
  if (!economicSystem) return null;

  const { capitalism, socialism, communism, classification, metrics } =
    economicSystem;

  const capDetails: string[] = [];
  if (metrics.heritageScore !== undefined) {
    capDetails.push(
      `Heritage 2026 Economic Freedom: ${metrics.heritageScore.toFixed(1)}/100`,
    );
  }
  if (metrics.heritagePropertyRights !== undefined) {
    capDetails.push(
      `Property Rights: ${metrics.heritagePropertyRights.toFixed(1)}/100`,
    );
  }
  if (metrics.fraserScore !== undefined) {
    capDetails.push(`Fraser EFW: ${metrics.fraserScore.toFixed(2)}/10`);
  }

  const socDetails: string[] = [];
  if (metrics.govExpenditurePctGdp !== undefined) {
    socDetails.push(
      `IMF Gov. Spending: ${metrics.govExpenditurePctGdp.toFixed(1)}% of GDP${metrics.govExpenditureYear ? ` (${metrics.govExpenditureYear})` : ""}`,
    );
  }
  if (metrics.taxRevenuePctGdp !== undefined) {
    socDetails.push(
      `Tax & Social Contrib.: ${metrics.taxRevenuePctGdp.toFixed(1)}% of GDP`,
    );
  }
  if (metrics.publicHealthSharePct !== undefined) {
    socDetails.push(`Public Health Share: ${metrics.publicHealthSharePct}%`);
  }
  if (metrics.vdemEgalitarian !== undefined) {
    socDetails.push(
      `V-Dem Egalitarian Index: ${metrics.vdemEgalitarian.toFixed(2)}/1`,
    );
  }

  const comDetails: string[] = [];
  if (metrics.isMarxistLeninist) {
    comDetails.push(
      "Formal single-party Marxist-Leninist state (CIA Factbook / QoG Bjørnskov-Rode)",
    );
  } else if (metrics.isCommunistRegime) {
    comDetails.push("State-socialist / command regime (QoG Bjørnskov-Rode)");
  } else {
    comDetails.push("Non-communist political system (QoG Bjørnskov-Rode)");
  }
  if (metrics.heritagePropertyRights !== undefined) {
    comDetails.push(
      `Private Property Protection: ${metrics.heritagePropertyRights.toFixed(1)}/100`,
    );
  }

  const bars: SystemBarItem[] = [
    {
      id: "capitalism",
      label: "Capitalism",
      score: capitalism,
      color: "#38bdf8", // Blue
      gradient: "linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)",
      bgTrack: "rgba(56, 189, 248, 0.14)",
      tooltip:
        capDetails.length > 0
          ? `Market freedom, private property & capital openness — ${capDetails.join(" • ")}`
          : "Market freedom, private property & capital openness (0–100)",
    },
    {
      id: "socialism",
      label: "Socialism",
      score: socialism,
      color: "#f59e0b", // Amber/Orange
      gradient: "linear-gradient(90deg, #d97706 0%, #fbbf24 100%)",
      bgTrack: "rgba(245, 158, 11, 0.14)",
      tooltip:
        socDetails.length > 0
          ? `Public welfare state, social spending & redistribution — ${socDetails.join(" • ")}`
          : "Public welfare state, social spending & redistribution (0–100)",
    },
    {
      id: "communism",
      label: "Communism",
      score: communism,
      color: "#ef4444", // Red
      gradient: "linear-gradient(90deg, #dc2626 0%, #f87171 100%)",
      bgTrack: "rgba(239, 68, 68, 0.14)",
      tooltip: `State command control & Marxist-Leninist governance — ${comDetails.join(" • ")}`,
    },
  ];

  const methodologyTooltip =
    "Independent 0–100 composite scores derived from verified datasets: Heritage Foundation Index of Economic Freedom (2026), Fraser Institute EFW & Bjørnskov-Rode Regime Data via University of Gothenburg QoG (Jan 2026), IMF WEO Government Expenditure, World Bank WDI, and V-Dem. Scores are independent (not forced to sum to 100) because mixed economies can simultaneously feature free markets and large welfare states.";

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2.5,
        backgroundColor: "rgba(15, 23, 42, 0.4)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
      }}
    >
      <Stack spacing={1.5}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
        >
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              ⚖️ Economic System Profile
            </Typography>
            <Tooltip title={methodologyTooltip} arrow>
              <InfoOutlinedIcon
                sx={{
                  fontSize: 15,
                  color: "text.secondary",
                  cursor: "help",
                  "&:hover": { color: "text.primary" },
                }}
              />
            </Tooltip>
          </Stack>
          <Chip
            label={classification}
            size="small"
            variant="outlined"
            sx={{
              fontSize: "0.7rem",
              height: 22,
              fontWeight: 600,
              color: "text.primary",
              borderColor: "rgba(255, 255, 255, 0.18)",
              backgroundColor: "rgba(255, 255, 255, 0.04)",
            }}
          />
        </Stack>

        <Stack spacing={1.25}>
          {bars.map((bar) => (
            <Tooltip key={bar.id} title={bar.tooltip} arrow placement="top">
              <Box sx={{ cursor: "default" }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                  sx={{ mb: 0.5 }}
                >
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: bar.color,
                        boxShadow: `0 0 6px ${bar.color}88`,
                      }}
                    />
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.82rem",
                        color: "text.primary",
                      }}
                    >
                      {bar.label}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.75} alignItems="baseline">
                    <Typography
                      variant="caption"
                      sx={{
                        color: "text.secondary",
                        fontSize: "0.7rem",
                        fontWeight: 500,
                      }}
                    >
                      {getDegreeLabel(bar.score)}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 800,
                        fontSize: "0.84rem",
                        color: bar.color,
                        minWidth: 44,
                        textAlign: "right",
                      }}
                    >
                      {bar.score}/100
                    </Typography>
                  </Stack>
                </Stack>

                <Box
                  role="progressbar"
                  aria-label={`${bar.label} score`}
                  aria-valuenow={bar.score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  sx={{
                    width: "100%",
                    height: 9,
                    borderRadius: 999,
                    backgroundColor: bar.bgTrack,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <Box
                    sx={{
                      width: `${Math.max(bar.score > 0 ? 2 : 0, Math.min(100, bar.score))}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: bar.gradient,
                      boxShadow: `0 0 8px ${bar.color}66`,
                      transition: "width 0.45s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                  />
                </Box>
              </Box>
            </Tooltip>
          ))}
        </Stack>

        <Typography
          variant="caption"
          sx={{
            color: "text.secondary",
            fontSize: "0.68rem",
            lineHeight: 1.4,
          }}
        >
          Composite model (0–100 each) • Sources: Heritage (2026), Fraser/QoG
          (2026), IMF, World Bank &amp; V-Dem
        </Typography>
      </Stack>
    </Paper>
  );
};
