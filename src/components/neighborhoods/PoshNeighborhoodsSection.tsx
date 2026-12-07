import ClearIcon from "@mui/icons-material/Clear";
import DiamondIcon from "@mui/icons-material/Diamond";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SearchIcon from "@mui/icons-material/Search";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import React, { useEffect, useMemo, useState } from "react";
import { PoshNeighborhoodInfo, UnifiedCountry } from "../../types/country";

interface PoshNeighborhoodsSectionProps {
  country: UnifiedCountry;
}

function getRankBadgeStyle(rank: number) {
  if (rank === 1) {
    return {
      backgroundColor: "rgba(251, 191, 36, 0.2)",
      color: "#fcd34d",
      border: "1px solid rgba(251, 191, 36, 0.45)",
    };
  }
  if (rank === 2) {
    return {
      backgroundColor: "rgba(226, 232, 240, 0.16)",
      color: "#e2e8f0",
      border: "1px solid rgba(226, 232, 240, 0.35)",
    };
  }
  if (rank === 3) {
    return {
      backgroundColor: "rgba(217, 119, 6, 0.2)",
      color: "#fdba74",
      border: "1px solid rgba(217, 119, 6, 0.45)",
    };
  }
  return {
    backgroundColor: "rgba(148, 163, 184, 0.12)",
    color: "#cbd5e1",
    border: "1px solid rgba(148, 163, 184, 0.25)",
  };
}

function getNeighborhoodMapsUrl(
  neighborhoodName: string,
  city: string,
  countryName: string,
): string {
  const q = encodeURIComponent(`${neighborhoodName}, ${city}, ${countryName}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export const PoshNeighborhoodsSection: React.FC<
  PoshNeighborhoodsSectionProps
> = ({ country }) => {
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("ALL");

  useEffect(() => {
    setSearch("");
    setSelectedCity("ALL");
  }, [country.code]);

  const neighborhoods = useMemo(
    () => country.poshNeighborhoods || [],
    [country.poshNeighborhoods],
  );

  const uniqueCities = useMemo(() => {
    const cityCounts = new Map<string, number>();
    neighborhoods.forEach((n) => {
      if (n.city) {
        cityCounts.set(n.city, (cityCounts.get(n.city) || 0) + 1);
      }
    });
    return Array.from(cityCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([city]) => city);
  }, [neighborhoods]);

  const rankedNeighborhoods = useMemo(
    () =>
      neighborhoods.map((item, idx) => ({
        ...item,
        rank: idx + 1,
      })),
    [neighborhoods],
  );

  const filteredNeighborhoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rankedNeighborhoods.filter((n) => {
      const matchesCity = selectedCity === "ALL" || n.city === selectedCity;
      if (!matchesCity) return false;
      if (!q) return true;
      return (
        n.name.toLowerCase().includes(q) ||
        n.city.toLowerCase().includes(q) ||
        (n.highlight && n.highlight.toLowerCase().includes(q))
      );
    });
  }, [rankedNeighborhoods, search, selectedCity]);

  return (
    <Card variant="outlined" sx={{ p: 1 }}>
      <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {/* Header Bar */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap={1.5}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            flexWrap="wrap"
          >
            <DiamondIcon sx={{ color: "#fbbf24", fontSize: 24 }} />
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
              Posh Neighborhoods
            </Typography>

            {neighborhoods.length > 0 && (
              <Chip
                label={`Top ${neighborhoods.length}`}
                size="small"
                sx={{
                  backgroundColor: "rgba(251, 191, 36, 0.15)",
                  color: "#fcd34d",
                  border: "1px solid rgba(251, 191, 36, 0.35)",
                  fontWeight: 700,
                  height: 22,
                  fontSize: "0.75rem",
                }}
              />
            )}

            {uniqueCities.length > 1 && (
              <Chip
                label={`${uniqueCities.length} Cities`}
                size="small"
                color="primary"
                variant="outlined"
                sx={{
                  fontWeight: 600,
                  height: 22,
                  fontSize: "0.75rem",
                }}
              />
            )}
          </Stack>

          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Curated Affluent &amp; Luxury Residential Enclaves
          </Typography>
        </Stack>

        <Divider />

        {neighborhoods.length > 0 ? (
          <Stack spacing={2}>
            {/* Search & City Filter Controls */}
            {neighborhoods.length > 5 && (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                alignItems={{ xs: "stretch", sm: "center" }}
                justifyContent="space-between"
                flexWrap="wrap"
                useFlexGap
              >
                <TextField
                  size="small"
                  placeholder="Filter by neighborhood, city, or vibe..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon
                            fontSize="small"
                            sx={{ color: "text.secondary" }}
                          />
                        </InputAdornment>
                      ),
                      endAdornment: search ? (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={() => setSearch("")}
                            edge="end"
                            aria-label="Clear neighborhood search"
                          >
                            <ClearIcon fontSize="small" />
                          </IconButton>
                        </InputAdornment>
                      ) : null,
                    },
                  }}
                  sx={{
                    minWidth: { xs: "100%", sm: 280 },
                    maxWidth: { xs: "100%", sm: 340 },
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      backgroundColor: "rgba(15, 23, 42, 0.4)",
                    },
                  }}
                />

                {uniqueCities.length > 1 && (
                  <Stack
                    direction="row"
                    spacing={0.75}
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <Chip
                      label="All"
                      size="small"
                      clickable
                      onClick={() => setSelectedCity("ALL")}
                      color={selectedCity === "ALL" ? "primary" : "default"}
                      variant={selectedCity === "ALL" ? "filled" : "outlined"}
                      sx={{ fontSize: "0.72rem", height: 24 }}
                    />
                    {uniqueCities.slice(0, 6).map((city) => (
                      <Chip
                        key={city}
                        label={city}
                        size="small"
                        clickable
                        onClick={() =>
                          setSelectedCity((prev) =>
                            prev === city ? "ALL" : city,
                          )
                        }
                        color={selectedCity === city ? "primary" : "default"}
                        variant={selectedCity === city ? "filled" : "outlined"}
                        sx={{ fontSize: "0.72rem", height: 24 }}
                      />
                    ))}
                  </Stack>
                )}
              </Stack>
            )}

            {/* Neighborhood Cards Grid */}
            {filteredNeighborhoods.length === 0 ? (
              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  textAlign: "center",
                  borderRadius: 2,
                  backgroundColor: "rgba(15, 23, 42, 0.3)",
                }}
              >
                <Typography color="text.secondary">
                  No neighborhoods match your current filter.
                </Typography>
                <Button
                  size="small"
                  onClick={() => {
                    setSearch("");
                    setSelectedCity("ALL");
                  }}
                  sx={{ mt: 1, textTransform: "none" }}
                >
                  Reset filters
                </Button>
              </Paper>
            ) : (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, 1fr)",
                  },
                  gap: 1.5,
                }}
              >
                {filteredNeighborhoods.map(
                  (item: PoshNeighborhoodInfo & { rank: number }) => (
                    <Paper
                      key={`${item.name}-${item.city}`}
                      variant="outlined"
                      sx={{
                        p: 1.75,
                        borderRadius: 2,
                        backgroundColor: "rgba(30, 41, 59, 0.3)",
                        borderColor:
                          item.rank === 1
                            ? "rgba(251, 191, 36, 0.38)"
                            : "rgba(255, 255, 255, 0.08)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: 0.75,
                        transition:
                          "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.2s, box-shadow 0.2s",
                        "&:hover": {
                          borderColor: "rgba(251, 191, 36, 0.55)",
                          transform: "translateY(-2px)",
                          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3)",
                        },
                      }}
                    >
                      <Stack
                        direction="row"
                        alignItems="flex-start"
                        justifyContent="space-between"
                        spacing={1}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1}
                          sx={{ minWidth: 0 }}
                        >
                          <Chip
                            label={`#${item.rank}`}
                            size="small"
                            sx={{
                              ...getRankBadgeStyle(item.rank),
                              fontWeight: 800,
                              fontSize: "0.7rem",
                              height: 22,
                              minWidth: 34,
                              flexShrink: 0,
                            }}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="subtitle2"
                              sx={{
                                fontWeight: 700,
                                color: "text.primary",
                                fontSize: "0.95rem",
                                lineHeight: 1.25,
                              }}
                            >
                              {item.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: "primary.light",
                                fontWeight: 600,
                                fontSize: "0.75rem",
                                display: "block",
                              }}
                            >
                              📍 {item.city}
                            </Typography>
                          </Box>
                        </Stack>

                        <Tooltip title="View on Google Maps">
                          <IconButton
                            component="a"
                            href={getNeighborhoodMapsUrl(
                              item.name,
                              item.city,
                              country.name,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            size="small"
                            aria-label={`View ${item.name} on Google Maps`}
                            sx={{
                              color: "text.secondary",
                              flexShrink: 0,
                              "&:hover": {
                                color: "#fbbf24",
                                backgroundColor: "rgba(251, 191, 36, 0.1)",
                              },
                            }}
                          >
                            <OpenInNewIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>

                      {item.highlight && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.8rem",
                            lineHeight: 1.45,
                            pl: 0.25,
                          }}
                        >
                          {item.highlight}
                        </Typography>
                      )}
                    </Paper>
                  ),
                )}
              </Box>
            )}
          </Stack>
        ) : (
          <Paper
            variant="outlined"
            sx={{
              p: 2.5,
              textAlign: "center",
              borderRadius: 2,
              backgroundColor: "rgba(30, 41, 59, 0.2)",
              borderColor: "rgba(255, 255, 255, 0.05)",
            }}
          >
            <Typography
              color="text.secondary"
              sx={{ fontStyle: "italic", fontSize: "0.95rem" }}
            >
              No affluent residential neighborhoods recorded for this territory.
            </Typography>
          </Paper>
        )}
      </CardContent>
    </Card>
  );
};

export default PoshNeighborhoodsSection;
