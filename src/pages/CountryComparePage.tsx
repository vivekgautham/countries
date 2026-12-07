import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ClearIcon from "@mui/icons-material/Clear";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import FlightIcon from "@mui/icons-material/Flight";
import LanguageIcon from "@mui/icons-material/Language";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PublicIcon from "@mui/icons-material/Public";
import TerrainIcon from "@mui/icons-material/Terrain";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import React, { useMemo, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { useCountriesData } from "../api/countriesApi";
import { UnifiedCountry } from "../types/country";
import AppVersionBadge from "../components/layout/AppVersionBadge";
import {
  calculateDensity,
  findSharedItems,
  formatNumber,
  getTopCountryByMetric,
} from "../utils/comparisonUtils";
import { getCountryEmoji } from "../utils/countryUtils";
import { getNptBadgeConfig } from "../utils/nptUtils";
import { getTaxBadgeConfig } from "../utils/taxUtils";
import { formatCoastline } from "../data/coastlineData";
import {
  getGradeBadgeConfig,
  getOutlookBadgeConfig,
} from "../utils/creditRatingUtils";
import { useDocumentTitle } from "../utils/useDocumentTitle";
import {
  formatGdp,
  formatGdpFull,
  formatGdpGrowth,
  formatGdpPerCapita,
  formatInflation,
  formatInternetUsage,
  formatLifeExpectancy,
  formatPercent,
  formatPppFull,
  formatPppPerCapita,
  formatRenewableEnergy,
  formatCo2PerCapita,
  formatCo2Emissions,
  formatForestCover,
  formatElectricPowerConsumption,
  formatElectricityAccess,
  formatUnemployment,
  formatGovernmentDebt,
  formatFdiInflows,
  formatTaxRevenue,
  formatLiteracyRate,
  formatFertilityRate,
  formatUrbanPopulation,
  formatGini,
  formatMobileSubscriptions,
} from "../utils/gdpUtils";
import { formatPm25, getAqiBadgeConfig } from "../utils/airQualityUtils";

const MAX_COMPARE_COUNTRIES = 4;

export default function CountryComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: allCountries = [], isLoading } = useCountriesData();

  const [copiedSnackbar, setCopiedSnackbar] = useState(false);
  const [searchInputValue, setSearchInputValue] = useState("");

  // Selected country codes from URL query param ?c=US,CA,MX
  const selectedCodes = useMemo(() => {
    const query = searchParams.get("c") || searchParams.get("countries") || "";
    if (!query.trim()) return [];
    return query
      .split(",")
      .map((code) => code.trim().toUpperCase())
      .filter((code, idx, arr) => code.length > 0 && arr.indexOf(code) === idx)
      .slice(0, MAX_COMPARE_COUNTRIES);
  }, [searchParams]);

  // Selected Country objects
  const selectedCountries = useMemo(() => {
    return selectedCodes
      .map((code) =>
        allCountries.find(
          (c) =>
            c.code.toUpperCase() === code ||
            (c.code3 && c.code3.toUpperCase() === code),
        ),
      )
      .filter((c): c is UnifiedCountry => Boolean(c));
  }, [selectedCodes, allCountries]);

  useDocumentTitle({
    title:
      selectedCountries.length > 0
        ? `Compare ${selectedCountries.map((c) => c.name).join(" vs ")} – Economy, Taxes & Demographics`
        : "Compare Countries Side-by-Side",
    description:
      selectedCountries.length > 0
        ? `Side-by-side comparison of ${selectedCountries.map((c) => c.name).join(", ")}: GDP, taxes, airports, population, cost, and rankings.`
        : "Compare up to 4 countries side-by-side across economy, taxes, population, and infrastructure.",
    canonicalPath: `/compare${selectedCodes.length > 0 ? `?c=${selectedCodes.join(",")}` : ""}`,
  });

  // Update URL search params
  const updateSelectedCodes = (newCodes: string[]) => {
    const clean = newCodes
      .map((c) => c.toUpperCase().trim())
      .filter(Boolean)
      .slice(0, MAX_COMPARE_COUNTRIES);

    if (clean.length === 0) {
      searchParams.delete("c");
      searchParams.delete("countries");
      setSearchParams(searchParams, { replace: true });
    } else {
      searchParams.set("c", clean.join(","));
      searchParams.delete("countries");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleAddCountry = (country: UnifiedCountry | null) => {
    if (!country) return;
    if (selectedCodes.includes(country.code.toUpperCase())) return;
    if (selectedCodes.length >= MAX_COMPARE_COUNTRIES) return;
    updateSelectedCodes([...selectedCodes, country.code]);
    setSearchInputValue("");
  };

  const handleRemoveCountry = (code: string) => {
    updateSelectedCodes(selectedCodes.filter((c) => c !== code.toUpperCase()));
  };

  const handleClearAll = () => {
    updateSelectedCodes([]);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedSnackbar(true);
  };

  // Metrics for highlights
  const totalPopulation = useMemo(() => {
    return selectedCountries.reduce((acc, c) => acc + (c.population || 0), 0);
  }, [selectedCountries]);

  const totalArea = useMemo(() => {
    return selectedCountries.reduce((acc, c) => acc + (c.area || 0), 0);
  }, [selectedCountries]);

  const topPopulation = useMemo(() => {
    return getTopCountryByMetric(selectedCountries, (c) => c.population);
  }, [selectedCountries]);

  const topArea = useMemo(() => {
    return getTopCountryByMetric(selectedCountries, (c) => c.area);
  }, [selectedCountries]);

  const topAirports = useMemo(() => {
    return getTopCountryByMetric(
      selectedCountries,
      (c) => c.airports?.active ?? 0,
    );
  }, [selectedCountries]);

  const totalGdp = useMemo(() => {
    return selectedCountries.reduce((acc, c) => acc + (c.gdp?.nominal || 0), 0);
  }, [selectedCountries]);

  const topGdp = useMemo(() => {
    return getTopCountryByMetric(selectedCountries, (c) => c.gdp?.nominal ?? 0);
  }, [selectedCountries]);

  const topPpp = useMemo(() => {
    return getTopCountryByMetric(selectedCountries, (c) => c.gdp?.ppp ?? 0);
  }, [selectedCountries]);

  // Shared attributes
  const sharedLanguages = useMemo(() => {
    return findSharedItems(selectedCountries.map((c) => c.languages));
  }, [selectedCountries]);

  const sharedCurrencies = useMemo(() => {
    return findSharedItems(selectedCountries.map((c) => c.currencies));
  }, [selectedCountries]);

  // Code3 to Country Map for borders
  const code3ToCountryMap = useMemo(() => {
    const map = new Map<string, UnifiedCountry>();
    allCountries.forEach((c) => {
      if (c.code3) {
        map.set(c.code3.toUpperCase(), c);
      }
    });
    return map;
  }, [allCountries]);

  // Available countries to add (excluding already selected)
  const availableCountries = useMemo(() => {
    const selectedSet = new Set(selectedCodes);
    return allCountries.filter((c) => !selectedSet.has(c.code.toUpperCase()));
  }, [allCountries, selectedCodes]);

  if (isLoading && allCountries.length === 0) {
    return (
      <Container maxWidth="xl" sx={{ py: 8, textAlign: "center" }}>
        <CircularProgress color="primary" />
        <Typography sx={{ mt: 2, color: "text.secondary" }}>
          Loading country comparison data...
        </Typography>
      </Container>
    );
  }

  return (
    <Container
      maxWidth={false}
      sx={{
        maxWidth: 1720,
        py: { xs: 2.5, sm: 4 },
        px: { xs: 1.5, sm: 3 },
      }}
    >
      {/* Top Navigation Bar */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
        gap={2}
        sx={{ mb: 3 }}
      >
        <Button
          component={RouterLink}
          to="/"
          startIcon={<ArrowBackIcon />}
          variant="outlined"
          sx={{
            borderColor: "rgba(255, 255, 255, 0.15)",
            backgroundColor: "rgba(30, 41, 59, 0.5)",
            color: "text.primary",
            "&:hover": {
              borderColor: "primary.light",
              backgroundColor: "rgba(30, 41, 59, 0.8)",
            },
          }}
        >
          Back to Explorer
        </Button>

        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          flexWrap="wrap"
        >
          {selectedCountries.length > 0 && (
            <>
              <Button
                variant="outlined"
                size="small"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopyLink}
                sx={{
                  borderColor: "rgba(255, 255, 255, 0.15)",
                  color: "text.secondary",
                  "&:hover": {
                    borderColor: "primary.light",
                    color: "text.primary",
                  },
                }}
              >
                Share Link
              </Button>
              <Button
                variant="text"
                size="small"
                color="inherit"
                startIcon={<ClearIcon />}
                onClick={handleClearAll}
                sx={{
                  color: "text.secondary",
                  "&:hover": { color: "error.light" },
                }}
              >
                Clear All
              </Button>
            </>
          )}
          <AppVersionBadge compact />
        </Stack>
      </Stack>

      {/* Main Title Section */}
      <Box sx={{ mb: 4, textAlign: "center" }}>
        <Stack spacing={1.5} alignItems="center">
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.03em",
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              fontSize: { xs: "2rem", sm: "2.75rem" },
            }}
          >
            <Box component="span" sx={{ fontSize: "1.1em", lineHeight: 1 }}>
              ⚖️
            </Box>
            <Box
              component="span"
              sx={{
                background:
                  "linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Country Comparison
            </Box>
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: "text.secondary", maxWidth: 700 }}
          >
            Compare geography, population, economy, culture, and aviation
            infrastructure side-by-side (up to {MAX_COMPARE_COUNTRIES}{" "}
            countries).
          </Typography>
        </Stack>
      </Box>

      {/* Search and Selector Controls */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 4,
          borderRadius: 3.5,
          backgroundColor: "rgba(30, 41, 59, 0.7)",
          backdropFilter: "blur(16px)",
          borderColor: "rgba(255, 255, 255, 0.1)",
        }}
      >
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            alignItems="center"
          >
            <Box sx={{ width: "100%", flexGrow: 1 }}>
              <Autocomplete
                options={availableCountries}
                getOptionLabel={(option) => `${option.name} (${option.code})`}
                disabled={selectedCodes.length >= MAX_COMPARE_COUNTRIES}
                inputValue={searchInputValue}
                onInputChange={(_, newInputValue, reason) => {
                  if (reason === "input") {
                    setSearchInputValue(newInputValue);
                  } else if (reason === "reset" || reason === "clear") {
                    setSearchInputValue("");
                  }
                }}
                onChange={(_, value) => {
                  handleAddCountry(value);
                  setSearchInputValue("");
                }}
                value={null}
                autoHighlight
                clearOnBlur
                selectOnFocus
                filterOptions={(options, state) => {
                  const query = state.inputValue.trim().toLowerCase();
                  if (!query) return options;
                  return options.filter(
                    (opt) =>
                      opt.name.toLowerCase().includes(query) ||
                      (opt.officialName &&
                        opt.officialName.toLowerCase().includes(query)) ||
                      opt.code.toLowerCase().includes(query) ||
                      (opt.code3 && opt.code3.toLowerCase().includes(query)) ||
                      (opt.capital &&
                        opt.capital.toLowerCase().includes(query)) ||
                      (opt.cities?.some(
                        (city) =>
                          city.name.toLowerCase().includes(query) ||
                          (city.adminName &&
                            city.adminName.toLowerCase().includes(query)),
                      ) ??
                        false) ||
                      (opt.poshNeighborhoods?.some(
                        (n) =>
                          n.name.toLowerCase().includes(query) ||
                          n.city.toLowerCase().includes(query),
                      ) ??
                        false) ||
                      (opt.npt?.statusLabel &&
                        opt.npt.statusLabel.toLowerCase().includes(query)) ||
                      (query === "npt" && Boolean(opt.npt)),
                  );
                }}
                renderOption={(props, option) => {
                  const flagUrl = `https://flagcdn.com/w40/${option.code.toLowerCase()}.png`;
                  return (
                    <li {...props} key={option.code}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          py: 0.5,
                          px: 1,
                          width: "100%",
                        }}
                      >
                        <Box
                          component="img"
                          src={flagUrl}
                          alt=""
                          sx={{
                            width: 24,
                            height: 16,
                            borderRadius: 0.5,
                            objectFit: "cover",
                          }}
                          onError={(
                            e: React.SyntheticEvent<HTMLImageElement>,
                          ) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {option.name}{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              sx={{ color: "text.secondary" }}
                            >
                              ({option.code})
                            </Typography>
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary", display: "block" }}
                          >
                            🏛️ {option.capital || "N/A"} • 🌐 {option.region}
                            {option.npt && ` • ⚛️ ${option.npt.statusLabel}`}
                          </Typography>
                        </Box>
                      </Box>
                    </li>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder={
                      selectedCodes.length >= MAX_COMPARE_COUNTRIES
                        ? `Maximum limit of ${MAX_COMPARE_COUNTRIES} countries reached`
                        : "Type to search and add a country to compare..."
                    }
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <AddIcon
                            sx={{ color: "primary.light", mr: 1, ml: 0.5 }}
                          />
                          {params.InputProps.startAdornment}
                        </>
                      ),
                    }}
                    sx={{
                      "& fieldset": {
                        borderColor: "rgba(255, 255, 255, 0.12)",
                      },
                      "&:hover fieldset": {
                        borderColor: "primary.light",
                      },
                    }}
                  />
                )}
              />
            </Box>
          </Stack>
        </Stack>
      </Paper>

      {/* Comparison View Content */}
      {selectedCountries.length === 0 ? (
        <Paper
          variant="outlined"
          sx={{
            p: 8,
            textAlign: "center",
            borderRadius: 4,
            backgroundColor: "rgba(30, 41, 59, 0.3)",
            borderStyle: "dashed",
            borderColor: "rgba(255, 255, 255, 0.15)",
          }}
        >
          <Stack spacing={2} alignItems="center">
            <Typography sx={{ fontSize: "3.5rem" }}>⚖️</Typography>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
              No Countries Selected for Comparison
            </Typography>
            <Typography color="text.secondary" sx={{ maxWidth: 500 }}>
              Search and add countries above to explore side-by-side comparisons
              of demographics, geography, culture, economy, and aviation
              infrastructure.
            </Typography>
          </Stack>
        </Paper>
      ) : selectedCountries.length === 1 ? (
        <Paper
          variant="outlined"
          sx={{
            p: 6,
            textAlign: "center",
            borderRadius: 4,
            backgroundColor: "rgba(30, 41, 59, 0.3)",
            borderStyle: "dashed",
            borderColor: "rgba(255, 255, 255, 0.15)",
          }}
        >
          <Stack spacing={2} alignItems="center">
            <Typography sx={{ fontSize: "3rem" }}>
              {getCountryEmoji(selectedCountries[0].code)}
            </Typography>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
              Add at least one more country
            </Typography>
            <Typography color="text.secondary" sx={{ maxWidth: 500 }}>
              You have currently selected{" "}
              <strong>{selectedCountries[0].name}</strong>. Add another country
              above to unlock side-by-side insights and ratio distributions.
            </Typography>
          </Stack>
        </Paper>
      ) : (
        <Stack spacing={4}>
          {/* Header Country Columns Grid */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: `repeat(${selectedCountries.length}, minmax(0, 1fr))`,
              },
              gap: 2,
            }}
          >
            {selectedCountries.map((country) => {
              const codeLower = country.code.toLowerCase();
              const flagUrl = `https://flagcdn.com/w320/${codeLower}.png`;

              return (
                <Card
                  key={country.code}
                  variant="outlined"
                  sx={{
                    borderRadius: 3,
                    position: "relative",
                    overflow: "hidden",
                    backgroundColor: "rgba(30, 41, 59, 0.8)",
                    borderColor: "rgba(255, 255, 255, 0.12)",
                  }}
                >
                  {/* Remove Button */}
                  <IconButton
                    size="small"
                    onClick={() => handleRemoveCountry(country.code)}
                    sx={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      zIndex: 2,
                      backgroundColor: "rgba(15, 23, 42, 0.7)",
                      backdropFilter: "blur(8px)",
                      color: "text.secondary",
                      "&:hover": {
                        backgroundColor: "rgba(239, 68, 68, 0.8)",
                        color: "#ffffff",
                      },
                    }}
                    title={`Remove ${country.name}`}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>

                  {/* Flag Banner */}
                  <Box
                    sx={{
                      position: "relative",
                      width: "100%",
                      aspectRatio: "16 / 9",
                      backgroundColor: "#020617",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    <Box
                      component="img"
                      src={flagUrl}
                      alt={`Flag of ${country.name}`}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                      onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <Typography
                      sx={{
                        position: "absolute",
                        fontSize: "3rem",
                        pointerEvents: "none",
                      }}
                    >
                      {getCountryEmoji(country.code)}
                    </Typography>
                  </Box>

                  <CardContent sx={{ p: 2 }}>
                    <Stack spacing={1.5}>
                      <Box>
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          gap={1}
                        >
                          <Typography
                            variant="h6"
                            sx={{
                              fontWeight: 800,
                              fontSize: "1.1rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={country.name}
                          >
                            {country.name}
                          </Typography>
                          <Stack direction="row" spacing={0.5}>
                            <Chip
                              size="small"
                              label={country.code}
                              sx={{
                                height: 20,
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                backgroundColor: "rgba(99, 102, 241, 0.2)",
                                color: "primary.light",
                              }}
                            />
                            {country.code3 && (
                              <Chip
                                size="small"
                                label={country.code3}
                                sx={{
                                  height: 20,
                                  fontSize: "0.7rem",
                                  fontWeight: 700,
                                  backgroundColor: "rgba(168, 85, 247, 0.2)",
                                  color: "secondary.light",
                                }}
                              />
                            )}
                          </Stack>
                        </Stack>

                        {country.officialName && (
                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              display: "block",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              mt: 0.25,
                            }}
                            title={country.officialName}
                          >
                            {country.officialName}
                          </Typography>
                        )}
                      </Box>

                      <Button
                        component={RouterLink}
                        to={`/country/${country.code.toLowerCase()}`}
                        target="_blank"
                        rel="noopener"
                        variant="outlined"
                        size="small"
                        endIcon={<OpenInNewIcon fontSize="small" />}
                        fullWidth
                        sx={{
                          fontSize: "0.75rem",
                          py: 0.5,
                          borderColor: "rgba(255, 255, 255, 0.15)",
                        }}
                      >
                        Full Details
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              );
            })}
          </Box>

          {/* Key Metrics Comparison Bars (Visual Gauge Section) */}
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2.5, sm: 3 },
              borderRadius: 3.5,
              backgroundColor: "rgba(30, 41, 59, 0.7)",
              backdropFilter: "blur(12px)",
              borderColor: "rgba(255, 255, 255, 0.1)",
            }}
          >
            <Stack spacing={3}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <TerrainIcon sx={{ color: "primary.light" }} />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Visual Metric Distribution
                </Typography>
              </Stack>

              {/* Population Bar Breakdown */}
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    👥 Population Comparison
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    Combined: {formatNumber(totalPopulation)}
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: `repeat(${selectedCountries.length}, minmax(0, 1fr))`,
                    },
                    gap: 1.5,
                  }}
                >
                  {selectedCountries.map((c) => {
                    const pct =
                      totalPopulation > 0
                        ? ((c.population || 0) / totalPopulation) * 100
                        : 0;
                    const isTop = topPopulation.topIds.includes(c.code);

                    return (
                      <Paper
                        key={c.code}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: isTop
                            ? "rgba(99, 102, 241, 0.1)"
                            : "rgba(15, 23, 42, 0.4)",
                          borderColor: isTop
                            ? "primary.main"
                            : "rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Stack spacing={0.75}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="caption"
                              sx={{ fontWeight: 700 }}
                            >
                              {c.name}
                            </Typography>
                            {isTop && selectedCountries.length > 1 && (
                              <Chip
                                label="Largest 👑"
                                size="small"
                                color="primary"
                                sx={{ height: 18, fontSize: "0.65rem" }}
                              />
                            )}
                          </Stack>

                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {formatNumber(c.population)}
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: "rgba(255, 255, 255, 0.08)",
                              "& .MuiLinearProgress-bar": {
                                backgroundColor: isTop
                                  ? "primary.main"
                                  : "secondary.main",
                              },
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              textAlign: "right",
                              fontSize: "0.7rem",
                            }}
                          >
                            {pct.toFixed(1)}% of total
                          </Typography>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Box>
              </Box>

              <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.08)" }} />

              {/* Land Area Breakdown */}
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    🗺️ Land Area Comparison
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    Combined: {formatNumber(totalArea)} km²
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: `repeat(${selectedCountries.length}, minmax(0, 1fr))`,
                    },
                    gap: 1.5,
                  }}
                >
                  {selectedCountries.map((c) => {
                    const pct =
                      totalArea > 0 ? ((c.area || 0) / totalArea) * 100 : 0;
                    const isTop = topArea.topIds.includes(c.code);

                    return (
                      <Paper
                        key={c.code}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: isTop
                            ? "rgba(168, 85, 247, 0.1)"
                            : "rgba(15, 23, 42, 0.4)",
                          borderColor: isTop
                            ? "secondary.main"
                            : "rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Stack spacing={0.75}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="caption"
                              sx={{ fontWeight: 700 }}
                            >
                              {c.name}
                            </Typography>
                            {isTop && selectedCountries.length > 1 && (
                              <Chip
                                label="Largest 🌍"
                                size="small"
                                color="secondary"
                                sx={{ height: 18, fontSize: "0.65rem" }}
                              />
                            )}
                          </Stack>

                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {c.area ? `${formatNumber(c.area)} km²` : "N/A"}
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: "rgba(255, 255, 255, 0.08)",
                              "& .MuiLinearProgress-bar": {
                                backgroundColor: "secondary.main",
                              },
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              textAlign: "right",
                              fontSize: "0.7rem",
                            }}
                          >
                            {pct.toFixed(1)}% of total
                          </Typography>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Box>
              </Box>

              <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.08)" }} />

              {/* Aviation Leader Breakdown */}
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    ✈️ Active Airports Infrastructure
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: `repeat(${selectedCountries.length}, minmax(0, 1fr))`,
                    },
                    gap: 1.5,
                  }}
                >
                  {selectedCountries.map((c) => {
                    const activeCount = c.airports?.active ?? 0;
                    const isTop = topAirports.topIds.includes(c.code);

                    return (
                      <Paper
                        key={c.code}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: isTop
                            ? "rgba(59, 130, 246, 0.1)"
                            : "rgba(15, 23, 42, 0.4)",
                          borderColor: isTop
                            ? "info.main"
                            : "rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Stack spacing={0.75}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="caption"
                              sx={{ fontWeight: 700 }}
                            >
                              {c.name}
                            </Typography>
                            {isTop && selectedCountries.length > 1 && (
                              <Chip
                                label="Top Hub ✈️"
                                size="small"
                                color="info"
                                sx={{ height: 18, fontSize: "0.65rem" }}
                              />
                            )}
                          </Stack>

                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {formatNumber(activeCount)} active
                          </Typography>

                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary" }}
                          >
                            {c.airports?.large ?? 0} large hubs •{" "}
                            {c.airports?.medium ?? 0} medium airports
                          </Typography>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Box>
              </Box>

              <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.08)" }} />

              {/* Nominal GDP Breakdown */}
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    💰 Nominal GDP Comparison
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    Combined: {formatGdpFull(totalGdp)}
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: `repeat(${selectedCountries.length}, minmax(0, 1fr))`,
                    },
                    gap: 1.5,
                  }}
                >
                  {selectedCountries.map((c) => {
                    const pct =
                      totalGdp > 0
                        ? ((c.gdp?.nominal || 0) / totalGdp) * 100
                        : 0;
                    const isTop = topGdp.topIds.includes(c.code);

                    return (
                      <Paper
                        key={c.code}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: isTop
                            ? "rgba(16, 185, 129, 0.1)"
                            : "rgba(15, 23, 42, 0.4)",
                          borderColor: isTop
                            ? "success.main"
                            : "rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Stack spacing={0.75}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="caption"
                              sx={{ fontWeight: 700 }}
                            >
                              {c.name}
                            </Typography>
                            {isTop && selectedCountries.length > 1 && (
                              <Chip
                                label="Largest 💰"
                                size="small"
                                color="success"
                                sx={{ height: 18, fontSize: "0.65rem" }}
                              />
                            )}
                          </Stack>

                          <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            {c.gdp ? formatGdp(c.gdp.nominal) : "N/A"}
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: "rgba(255, 255, 255, 0.08)",
                              "& .MuiLinearProgress-bar": {
                                backgroundColor: isTop
                                  ? "success.main"
                                  : "#10b981",
                              },
                            }}
                          />
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="caption"
                              sx={{
                                color: "text.secondary",
                                fontSize: "0.7rem",
                              }}
                            >
                              {c.gdp?.year ? `Year ${c.gdp.year}` : ""}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: "text.secondary",
                                textAlign: "right",
                                fontSize: "0.7rem",
                              }}
                            >
                              {pct.toFixed(1)}% of total
                            </Typography>
                          </Stack>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Box>
              </Box>
            </Stack>
          </Paper>

          {/* Detailed Categorical Tables */}
          {/* 1. Geography & Demographics */}
          <ComparisonSection
            title="Geography & Demographics"
            icon={<PublicIcon sx={{ color: "primary.light" }} />}
            countries={selectedCountries}
            rows={[
              {
                label: "Capital City",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    🏛️ {c.capital || "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Major Cities",
                render: (c) => {
                  const cities = [...(c.cities || [])].sort((a, b) =>
                    a.name.localeCompare(b.name),
                  );
                  if (cities.length === 0) {
                    return (
                      <Typography
                        variant="body2"
                        sx={{ color: "text.secondary", fontStyle: "italic" }}
                      >
                        No cities listed
                      </Typography>
                    );
                  }
                  return (
                    <Stack spacing={0.6}>
                      {cities.slice(0, 5).map((city) => (
                        <Typography
                          key={city.name}
                          variant="body2"
                          sx={{
                            fontWeight: city.isCapital ? 700 : 500,
                            color: city.isCapital
                              ? "primary.light"
                              : "text.primary",
                            fontSize: "0.85rem",
                          }}
                        >
                          {city.isCapital ? "🏛️ " : "🏙️ "}
                          {city.name}
                          {city.adminName ? ` (${city.adminName})` : ""}
                        </Typography>
                      ))}
                      {cities.length > 5 && (
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary", fontStyle: "italic" }}
                        >
                          +{cities.length - 5} more
                        </Typography>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Top Posh Neighborhoods",
                render: (c) => {
                  const neighborhoods = c.poshNeighborhoods || [];
                  if (neighborhoods.length === 0) {
                    return (
                      <Typography
                        variant="body2"
                        sx={{ color: "text.secondary", fontStyle: "italic" }}
                      >
                        None recorded
                      </Typography>
                    );
                  }
                  return (
                    <Stack spacing={0.6}>
                      {neighborhoods.slice(0, 5).map((n, idx) => (
                        <Typography
                          key={`${n.name}-${n.city}`}
                          variant="body2"
                          sx={{
                            fontWeight: idx === 0 ? 700 : 500,
                            color: idx === 0 ? "#fcd34d" : "text.primary",
                            fontSize: "0.85rem",
                          }}
                        >
                          {idx === 0 ? "💎 " : `#${idx + 1} `}
                          {n.name}
                          {n.city ? ` (${n.city})` : ""}
                        </Typography>
                      ))}
                      {neighborhoods.length > 5 && (
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary", fontStyle: "italic" }}
                        >
                          +{neighborhoods.length - 5} more
                        </Typography>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Region / Subregion",
                render: (c) => (
                  <Stack spacing={0.5}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {c.region}
                    </Typography>
                    {c.subregion && (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        {c.subregion}
                      </Typography>
                    )}
                  </Stack>
                ),
              },
              {
                label: "Population",
                render: (c) => {
                  const isTop = topPopulation.topIds.includes(c.code);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {formatNumber(c.population)}
                        </Typography>
                        {isTop && selectedCountries.length > 1 && (
                          <Chip
                            label="Top"
                            size="small"
                            color="primary"
                            sx={{ height: 18, fontSize: "0.65rem" }}
                          />
                        )}
                      </Stack>
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary", fontSize: "0.7rem" }}
                      >
                        {c.gdp?.populationSource ||
                          c.gdp?.source ||
                          "World Bank (WDI)"}
                        {c.gdp?.populationYear
                          ? ` (${c.gdp.populationYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  );
                },
              },

              {
                label: "Land Area",
                render: (c) => {
                  const isTop = topArea.topIds.includes(c.code);
                  return (
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {c.area ? `${formatNumber(c.area)} km²` : "N/A"}
                      </Typography>
                      {isTop && selectedCountries.length > 1 && (
                        <Chip
                          label="Top"
                          size="small"
                          color="secondary"
                          sx={{ height: 18, fontSize: "0.65rem" }}
                        />
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Population Density",
                render: (c) => {
                  const density = calculateDensity(c.population, c.area);
                  return (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {density !== null
                        ? `${density.toLocaleString()} / km²`
                        : "N/A"}
                    </Typography>
                  );
                },
              },
              {
                label: "Urbanization Rate",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.urbanPopulation !== undefined
                      ? `${formatUrbanPopulation(c.gdp.urbanPopulation)}${c.gdp.urbanPopulationYear ? ` (${c.gdp.urbanPopulationYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Life Expectancy",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.lifeExpectancy !== undefined
                      ? `${formatLifeExpectancy(c.gdp.lifeExpectancy)}${c.gdp.lifeExpectancyYear ? ` (${c.gdp.lifeExpectancyYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Fertility Rate",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.fertilityRate !== undefined
                      ? `${formatFertilityRate(c.gdp.fertilityRate)} births/woman${c.gdp.fertilityRateYear ? ` (${c.gdp.fertilityRateYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Unemployment Rate",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.unemployment !== undefined
                      ? `${formatUnemployment(c.gdp.unemployment)}${c.gdp.unemploymentYear ? ` (${c.gdp.unemploymentYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Adult Literacy Rate",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.literacyRate !== undefined
                      ? `${formatLiteracyRate(c.gdp.literacyRate)}${c.gdp.literacyRateYear ? ` (${c.gdp.literacyRateYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Income Inequality (Gini)",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.gini !== undefined
                      ? `${formatGini(c.gdp.gini)}${c.gdp.giniYear ? ` (${c.gdp.giniYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Internet Adoption",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.internetUsers !== undefined
                      ? `${formatInternetUsage(c.gdp.internetUsers)}${c.gdp.internetUsersYear ? ` (${c.gdp.internetUsersYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Mobile Subscriptions",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.mobileSubscriptions !== undefined
                      ? `${formatMobileSubscriptions(c.gdp.mobileSubscriptions)} / 100${c.gdp.mobileSubscriptionsYear ? ` (${c.gdp.mobileSubscriptionsYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Landlocked",
                render: (c) => (
                  <Chip
                    size="small"
                    label={c.landlocked ? "Landlocked" : "Coastal / Island"}
                    variant={c.landlocked ? "filled" : "outlined"}
                    color={c.landlocked ? "warning" : "default"}
                    sx={{ height: 22, fontSize: "0.75rem" }}
                  />
                ),
              },
              {
                label: "Coastline Length",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.coastline !== undefined
                      ? formatCoastline(c.coastline)
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Border Countries",
                render: (c) => {
                  if (!c.borders || c.borders.length === 0) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        No land borders (Island/Territory)
                      </Typography>
                    );
                  }
                  return (
                    <Stack
                      direction="row"
                      spacing={0.5}
                      flexWrap="wrap"
                      sx={{ gap: 0.5 }}
                    >
                      {c.borders.map((borderCode) => {
                        const borderCountry = code3ToCountryMap.get(
                          borderCode.toUpperCase(),
                        );
                        return (
                          <Chip
                            key={borderCode}
                            size="small"
                            label={
                              borderCountry ? borderCountry.name : borderCode
                            }
                            variant="outlined"
                            component={RouterLink}
                            to={`/country/${(borderCountry?.code || borderCode).toLowerCase()}`}
                            clickable
                            sx={{
                              height: 20,
                              fontSize: "0.7rem",
                              backgroundColor: "rgba(15, 23, 42, 0.4)",
                            }}
                          />
                        );
                      })}
                    </Stack>
                  );
                },
              },
            ]}
          />

          {/* 2. Economy & National Accounts */}
          <ComparisonSection
            title="Economy & National Accounts"
            icon={<span style={{ fontSize: "1.2rem" }}>📊</span>}
            countries={selectedCountries}
            rows={[
              {
                label: "Nominal GDP",
                render: (c) => {
                  const isTop = topGdp.topIds.includes(c.code);
                  return (
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 800,
                          color: isTop ? "success.light" : "text.primary",
                        }}
                      >
                        {c.gdp ? formatGdpFull(c.gdp.nominal) : "N/A"}
                      </Typography>
                      {isTop && selectedCountries.length > 1 && (
                        <Chip
                          label="Top 👑"
                          size="small"
                          color="success"
                          sx={{
                            height: 18,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Reporting Year",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.year ? `📅 ${c.gdp.year}` : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "GDP per Capita",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.perCapita
                      ? `${formatGdpPerCapita(c.gdp.perCapita)} / person`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "GDP (PPP)",
                render: (c) => {
                  const isTop = topPpp.topIds.includes(c.code);
                  return (
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          color: isTop ? "success.light" : "text.primary",
                        }}
                      >
                        {c.gdp?.ppp ? formatPppFull(c.gdp.ppp) : "N/A"}
                      </Typography>
                      {isTop && selectedCountries.length > 1 && c.gdp?.ppp && (
                        <Chip
                          label="Top 👑"
                          size="small"
                          color="success"
                          sx={{
                            height: 18,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "GDP per Capita (PPP)",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.pppPerCapita
                      ? `${formatPppPerCapita(c.gdp.pppPerCapita)} / person`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Real GDP Growth",
                render: (c) => (
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                      color:
                        c.gdp?.growth !== undefined
                          ? c.gdp.growth > 0
                            ? "success.light"
                            : c.gdp.growth < 0
                              ? "error.light"
                              : "text.primary"
                          : "text.secondary",
                    }}
                  >
                    {c.gdp?.growth !== undefined
                      ? `${formatGdpGrowth(c.gdp.growth)}${c.gdp.growthYear ? ` (${c.gdp.growthYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Inflation Rate (CPI)",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.inflation !== undefined
                      ? `${formatInflation(c.gdp.inflation)}${c.gdp.inflationYear ? ` (${c.gdp.inflationYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Economic Sectors",
                render: (c) => {
                  if (!c.gdp?.sectors) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        N/A
                      </Typography>
                    );
                  }
                  const s = c.gdp.sectors;
                  return (
                    <Stack spacing={0.5} sx={{ minWidth: 120 }}>
                      {s.services !== undefined && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "#38bdf8", fontWeight: 600 }}
                          >
                            💼 Services
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700 }}
                          >
                            {formatPercent(s.services)}
                          </Typography>
                        </Stack>
                      )}
                      {s.industry !== undefined && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "#f59e0b", fontWeight: 600 }}
                          >
                            🏭 Industry
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700 }}
                          >
                            {formatPercent(s.industry)}
                          </Typography>
                        </Stack>
                      )}
                      {s.agriculture !== undefined && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "#10b981", fontWeight: 600 }}
                          >
                            🌾 Agriculture
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700 }}
                          >
                            {formatPercent(s.agriculture)}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Trade Exposure",
                render: (c) => {
                  if (
                    !c.gdp?.trade ||
                    (c.gdp.trade.exports === undefined &&
                      c.gdp.trade.imports === undefined)
                  ) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        N/A
                      </Typography>
                    );
                  }
                  const t = c.gdp.trade;
                  return (
                    <Stack spacing={0.5} sx={{ minWidth: 120 }}>
                      {t.exports !== undefined && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary", fontWeight: 600 }}
                          >
                            🚢 Exports
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700 }}
                          >
                            {formatPercent(t.exports)}
                          </Typography>
                        </Stack>
                      )}
                      {t.imports !== undefined && (
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          spacing={1}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary", fontWeight: 600 }}
                          >
                            📥 Imports
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700 }}
                          >
                            {formatPercent(t.imports)}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Public Debt (% of GDP)",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.governmentDebt !== undefined
                      ? `${formatGovernmentDebt(c.gdp.governmentDebt)}${c.gdp.governmentDebtYear ? ` (${c.gdp.governmentDebtYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "FDI Inflows (% of GDP)",
                render: (c) => (
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color:
                        c.gdp?.fdiInflows !== undefined
                          ? c.gdp.fdiInflows > 0
                            ? "success.light"
                            : c.gdp.fdiInflows < 0
                              ? "error.light"
                              : "text.primary"
                          : "text.secondary",
                    }}
                  >
                    {c.gdp?.fdiInflows !== undefined
                      ? `${formatFdiInflows(c.gdp.fdiInflows)}${c.gdp.fdiInflowsYear ? ` (${c.gdp.fdiInflowsYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Tax Revenue (% of GDP)",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.taxRevenue !== undefined
                      ? `${formatTaxRevenue(c.gdp.taxRevenue)}${c.gdp.taxRevenueYear ? ` (${c.gdp.taxRevenueYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Data Source",
                render: (c) => (
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    {c.gdp?.source || "World Bank (WDI)"}
                  </Typography>
                ),
              },
            ]}
          />

          {/* 2b. Sovereign Credit Ratings Comparison */}
          <ComparisonSection
            title="Sovereign Credit Ratings"
            icon={<span style={{ fontSize: "1.2rem" }}>🏛️</span>}
            countries={selectedCountries}
            rows={[
              {
                label: "Credit Classification",
                render: (c) => {
                  const ratings = c.creditRatings;
                  const badge = getGradeBadgeConfig(
                    ratings?.overallGrade,
                    ratings?.isInvestmentGrade,
                  );
                  return (
                    <Chip
                      size="small"
                      icon={
                        <span
                          style={{ fontSize: "0.85rem", marginLeft: "4px" }}
                        >
                          {badge.icon}
                        </span>
                      }
                      label={badge.label}
                      sx={{
                        fontWeight: 700,
                        backgroundColor: badge.bg,
                        borderColor: badge.border,
                        color: badge.color,
                        border: "1px solid",
                        height: 24,
                        fontSize: "0.75rem",
                      }}
                    />
                  );
                },
              },
              {
                label: "Composite Benchmark",
                render: (c) => {
                  const avg = c.creditRatings?.averageScore;
                  if (!avg) {
                    return (
                      <Typography variant="body2" color="text.secondary">
                        Unrated
                      </Typography>
                    );
                  }
                  return (
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 800,
                        color:
                          avg >= 12
                            ? "#34d399"
                            : avg > 1
                              ? "#fbbf24"
                              : "#f87171",
                      }}
                    >
                      {avg} / 21
                    </Typography>
                  );
                },
              },
              {
                label: "Standard & Poor's (S&P)",
                render: (c) => {
                  const sp = c.creditRatings?.sp;
                  if (!sp) {
                    return (
                      <Typography variant="body2" color="text.secondary">
                        NR (Not Rated)
                      </Typography>
                    );
                  }
                  const outlook = getOutlookBadgeConfig(sp.outlook);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.95rem",
                          color:
                            sp.grade === "investment"
                              ? "#34d399"
                              : sp.grade === "default"
                                ? "#f87171"
                                : "#fbbf24",
                        }}
                      >
                        {sp.rating}
                      </Typography>
                      <Chip
                        size="small"
                        icon={
                          <span
                            style={{ fontSize: "0.7rem", marginLeft: "4px" }}
                          >
                            {outlook.icon}
                          </span>
                        }
                        label={outlook.label}
                        sx={{
                          height: 20,
                          fontSize: "0.68rem",
                          fontWeight: 600,
                          backgroundColor: outlook.bg,
                          color: outlook.color,
                          border: `1px solid ${outlook.border}`,
                        }}
                      />
                    </Stack>
                  );
                },
              },
              {
                label: "Moody's Ratings",
                render: (c) => {
                  const moodys = c.creditRatings?.moodys;
                  if (!moodys) {
                    return (
                      <Typography variant="body2" color="text.secondary">
                        NR (Not Rated)
                      </Typography>
                    );
                  }
                  const outlook = getOutlookBadgeConfig(moodys.outlook);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.95rem",
                          color:
                            moodys.grade === "investment"
                              ? "#34d399"
                              : moodys.grade === "default"
                                ? "#f87171"
                                : "#fbbf24",
                        }}
                      >
                        {moodys.rating}
                      </Typography>
                      <Chip
                        size="small"
                        icon={
                          <span
                            style={{ fontSize: "0.7rem", marginLeft: "4px" }}
                          >
                            {outlook.icon}
                          </span>
                        }
                        label={outlook.label}
                        sx={{
                          height: 20,
                          fontSize: "0.68rem",
                          fontWeight: 600,
                          backgroundColor: outlook.bg,
                          color: outlook.color,
                          border: `1px solid ${outlook.border}`,
                        }}
                      />
                    </Stack>
                  );
                },
              },
              {
                label: "Fitch Ratings",
                render: (c) => {
                  const fitch = c.creditRatings?.fitch;
                  if (!fitch) {
                    return (
                      <Typography variant="body2" color="text.secondary">
                        NR (Not Rated)
                      </Typography>
                    );
                  }
                  const outlook = getOutlookBadgeConfig(fitch.outlook);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.95rem",
                          color:
                            fitch.grade === "investment"
                              ? "#34d399"
                              : fitch.grade === "default"
                                ? "#f87171"
                                : "#fbbf24",
                        }}
                      >
                        {fitch.rating}
                      </Typography>
                      <Chip
                        size="small"
                        icon={
                          <span
                            style={{ fontSize: "0.7rem", marginLeft: "4px" }}
                          >
                            {outlook.icon}
                          </span>
                        }
                        label={outlook.label}
                        sx={{
                          height: 20,
                          fontSize: "0.68rem",
                          fontWeight: 600,
                          backgroundColor: outlook.bg,
                          color: outlook.color,
                          border: `1px solid ${outlook.border}`,
                        }}
                      />
                    </Stack>
                  );
                },
              },
            ]}
          />

          {/* 3. Environment, Energy & Climate */}
          <ComparisonSection
            title="Environment, Energy & Climate"
            icon={<span style={{ fontSize: "1.2rem" }}>⚡</span>}
            countries={selectedCountries}
            rows={[
              {
                label: "Ambient PM2.5 Air Pollution",
                render: (c) => (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {formatPm25(c.airQuality?.pm25)}
                    </Typography>
                    {c.airQuality && (
                      <Chip
                        label={`${c.airQuality.category} (AQI ${c.airQuality.aqi})`}
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: "0.65rem",
                          fontWeight: 700,
                          backgroundColor: getAqiBadgeConfig(
                            c.airQuality.category,
                          ).bg,
                          color: getAqiBadgeConfig(c.airQuality.category).color,
                          border: `1px solid ${getAqiBadgeConfig(c.airQuality.category).border}`,
                        }}
                      />
                    )}
                  </Stack>
                ),
              },
              {
                label: "Renewable Energy Share",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.renewableEnergy !== undefined
                      ? `${formatRenewableEnergy(c.gdp.renewableEnergy)}${c.gdp.renewableEnergyYear ? ` (${c.gdp.renewableEnergyYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "CO₂ per Capita",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.co2PerCapita !== undefined
                      ? `${formatCo2PerCapita(c.gdp.co2PerCapita)}${c.gdp.co2PerCapitaYear ? ` (${c.gdp.co2PerCapitaYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Total CO₂ Emissions",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.co2Emissions !== undefined
                      ? `${formatCo2Emissions(c.gdp.co2Emissions)}${c.gdp.co2EmissionsYear ? ` (${c.gdp.co2EmissionsYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Forest Cover",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.forestCover !== undefined
                      ? `${formatForestCover(c.gdp.forestCover)}${c.gdp.forestCoverYear ? ` (${c.gdp.forestCoverYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Electric Power Consumption",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.electricPowerConsumption !== undefined
                      ? `${formatElectricPowerConsumption(c.gdp.electricPowerConsumption)} / person${c.gdp.electricPowerConsumptionYear ? ` (${c.gdp.electricPowerConsumptionYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Access to Electricity",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.gdp?.electricityAccess !== undefined
                      ? `${formatElectricityAccess(c.gdp.electricityAccess)}${c.gdp.electricityAccessYear ? ` (${c.gdp.electricityAccessYear})` : ""}`
                      : "N/A"}
                  </Typography>
                ),
              },
            ]}
          />

          {/* 4. Culture, Language & Governance */}
          <ComparisonSection
            title="Culture, Languages & Governance"
            icon={<LanguageIcon sx={{ color: "secondary.light" }} />}
            countries={selectedCountries}
            rows={[
              {
                label: "Spoken Languages",
                render: (c) => {
                  if (!c.languages || c.languages.length === 0) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        N/A
                      </Typography>
                    );
                  }
                  return (
                    <Stack
                      direction="row"
                      spacing={0.5}
                      flexWrap="wrap"
                      sx={{ gap: 0.5 }}
                    >
                      {c.languages.map((lang) => {
                        const isShared = sharedLanguages.has(lang);
                        return (
                          <Chip
                            key={lang}
                            size="small"
                            label={lang}
                            color={isShared ? "primary" : "default"}
                            variant={isShared ? "filled" : "outlined"}
                            sx={{
                              height: 22,
                              fontSize: "0.75rem",
                              fontWeight: isShared ? 700 : 500,
                            }}
                          />
                        );
                      })}
                    </Stack>
                  );
                },
              },
              {
                label: "Currencies",
                render: (c) => {
                  if (!c.currencies || c.currencies.length === 0) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        N/A
                      </Typography>
                    );
                  }
                  return (
                    <Stack
                      direction="row"
                      spacing={0.5}
                      flexWrap="wrap"
                      sx={{ gap: 0.5 }}
                    >
                      {c.currencies.map((curr) => {
                        const isShared = sharedCurrencies.has(curr);
                        return (
                          <Chip
                            key={curr}
                            size="small"
                            label={curr}
                            color={isShared ? "secondary" : "default"}
                            variant={isShared ? "filled" : "outlined"}
                            sx={{
                              height: 22,
                              fontSize: "0.75rem",
                              fontWeight: isShared ? 700 : 500,
                            }}
                          />
                        );
                      })}
                    </Stack>
                  );
                },
              },
              {
                label: "Calling Code",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.phoneCode ? `📞 ${c.phoneCode}` : "N/A"}
                  </Typography>
                ),
              },
              {
                label: "Timezones",
                render: (c) => (
                  <Stack spacing={0.75}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {c.timezones?.length ?? 0} timezone
                      {(c.timezones?.length ?? 0) === 1 ? "" : "s"}
                    </Typography>
                    {c.timezones && c.timezones.length > 0 ? (
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {c.timezones.map((tz) => (
                          <Chip
                            key={tz}
                            label={tz}
                            size="small"
                            variant="outlined"
                            sx={{
                              height: 20,
                              fontSize: "0.7rem",
                              backgroundColor: "rgba(15, 23, 42, 0.4)",
                              borderColor: "rgba(255, 255, 255, 0.1)",
                            }}
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        N/A
                      </Typography>
                    )}
                  </Stack>
                ),
              },
              {
                label: "UN Membership",
                render: (c) => (
                  <Chip
                    size="small"
                    label={
                      c.unMember ? "UN Member State" : "Non-Member / Observer"
                    }
                    color={c.unMember ? "success" : "default"}
                    variant="outlined"
                    sx={{ height: 22, fontSize: "0.75rem", fontWeight: 600 }}
                  />
                ),
              },
              {
                label: "Economic & Regional Blocs",
                render: (c) => {
                  const chips: React.ReactNode[] = [];
                  let description = "";

                  if (c.blocs?.isG7) {
                    chips.push(
                      <Chip
                        key="g7"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🏛️
                          </span>
                        }
                        label="G7 Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(99, 102, 241, 0.18)",
                          borderColor: "rgba(99, 102, 241, 0.45)",
                          border: "1px solid",
                          color: "#a5b4fc",
                        }}
                      />,
                    );
                    description = "Major advanced economy & key G20 power";
                  }

                  if (c.blocs?.isG20) {
                    chips.push(
                      <Chip
                        key="g20"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🌐
                          </span>
                        }
                        label="G20 Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(14, 165, 233, 0.18)",
                          borderColor: "rgba(14, 165, 233, 0.45)",
                          border: "1px solid",
                          color: "#38bdf8",
                        }}
                      />,
                    );
                    if (!description) {
                      description =
                        "Member of the G20 international economic forum";
                    }
                  } else if (c.blocs?.isG20Guest) {
                    chips.push(
                      <Chip
                        key="g20guest"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🌐
                          </span>
                        }
                        label="G20 Permanent Guest"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(245, 158, 11, 0.18)",
                          borderColor: "rgba(245, 158, 11, 0.45)",
                          border: "1px solid",
                          color: "#fcd34d",
                        }}
                      />,
                    );
                    description = "Permanent Guest Invitee to G20 summits";
                  }

                  if (c.blocs?.isGCC) {
                    chips.push(
                      <Chip
                        key="gcc"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🤝
                          </span>
                        }
                        label="GCC Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(16, 185, 129, 0.18)",
                          borderColor: "rgba(16, 185, 129, 0.45)",
                          border: "1px solid",
                          color: "#6ee7b7",
                        }}
                      />,
                    );
                    description = description
                      ? `${description} & Gulf Cooperation Council state`
                      : "Gulf Cooperation Council (GCC) Arab Gulf state";
                  }

                  if (c.blocs?.isEU) {
                    chips.push(
                      <Chip
                        key="eu"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🇪🇺
                          </span>
                        }
                        label="EU Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(59, 130, 246, 0.18)",
                          borderColor: "rgba(59, 130, 246, 0.45)",
                          border: "1px solid",
                          color: "#93c5fd",
                        }}
                      />,
                    );
                  }

                  if (c.blocs?.isSchengen) {
                    chips.push(
                      <Chip
                        key="schengen"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🛂
                          </span>
                        }
                        label="Schengen"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(6, 182, 212, 0.18)",
                          borderColor: "rgba(6, 182, 212, 0.45)",
                          border: "1px solid",
                          color: "#67e8f9",
                        }}
                      />,
                    );
                  }

                  if (c.blocs?.isEurozone) {
                    chips.push(
                      <Chip
                        key="eurozone"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            💶
                          </span>
                        }
                        label="Eurozone"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(16, 185, 129, 0.18)",
                          borderColor: "rgba(16, 185, 129, 0.45)",
                          border: "1px solid",
                          color: "#6ee7b7",
                        }}
                      />,
                    );
                  }

                  if (c.blocs?.isNATO) {
                    chips.push(
                      <Chip
                        key="nato"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🛡️
                          </span>
                        }
                        label="NATO Ally"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(99, 102, 241, 0.18)",
                          borderColor: "rgba(99, 102, 241, 0.45)",
                          border: "1px solid",
                          color: "#a5b4fc",
                        }}
                      />,
                    );
                  }

                  if (c.blocs?.isBRICS) {
                    chips.push(
                      <Chip
                        key="brics"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🪙
                          </span>
                        }
                        label="BRICS+ Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(245, 158, 11, 0.18)",
                          borderColor: "rgba(245, 158, 11, 0.45)",
                          border: "1px solid",
                          color: "#fcd34d",
                        }}
                      />,
                    );
                  }

                  if (c.blocs?.isOECD) {
                    chips.push(
                      <Chip
                        key="oecd"
                        size="small"
                        icon={
                          <span
                            style={{
                              fontSize: "0.75rem",
                              marginLeft: 3,
                            }}
                          >
                            🌐
                          </span>
                        }
                        label="OECD Member"
                        sx={{
                          height: 22,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: "rgba(20, 184, 166, 0.18)",
                          borderColor: "rgba(20, 184, 166, 0.45)",
                          border: "1px solid",
                          color: "#5eead4",
                        }}
                      />,
                    );
                  }

                  if (chips.length > 0) {
                    return (
                      <Stack spacing={0.5} alignItems="flex-start">
                        <Stack
                          direction="row"
                          spacing={0.5}
                          flexWrap="wrap"
                          gap={0.5}
                        >
                          {chips}
                        </Stack>
                        {description && (
                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              fontSize: "0.7rem",
                            }}
                          >
                            {description}
                          </Typography>
                        )}
                      </Stack>
                    );
                  }

                  return (
                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary" }}
                    >
                      Non-Member
                    </Typography>
                  );
                },
              },
              {
                label: "NPT Nuclear Treaty",

                render: (c) => {
                  const badge = getNptBadgeConfig(c.npt);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Tooltip title={badge.tooltip} arrow>
                        <Chip
                          size="small"
                          icon={
                            <span
                              style={{
                                fontSize: "0.85rem",
                                marginLeft: "4px",
                              }}
                            >
                              {badge.icon}
                            </span>
                          }
                          label={badge.label}
                          variant="outlined"
                          sx={{
                            height: 24,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            backgroundColor: badge.backgroundColor,
                            borderColor: badge.borderColor,
                            color: badge.textColor,
                            "& .MuiChip-label": { px: 0.75 },
                          }}
                        />
                      </Tooltip>
                      {c.npt?.depositedDate && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                          }}
                        >
                          Ratified: {c.npt.depositedDate}
                        </Typography>
                      )}
                      {c.npt?.notes && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.68rem",
                            fontStyle: "italic",
                            lineHeight: 1.3,
                          }}
                        >
                          {c.npt.notes}
                        </Typography>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Sovereignty & Territories",
                render: (c) => {
                  if (c.sovereignty) {
                    return (
                      <Stack spacing={0.5} alignItems="flex-start">
                        <Chip
                          size="small"
                          label={`Territory of ${c.sovereignty.sovereignName}`}
                          color="primary"
                          variant="outlined"
                          sx={{
                            height: 24,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            backgroundColor: "rgba(99, 102, 241, 0.12)",
                          }}
                        />
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                          }}
                        >
                          {c.sovereignty.typeLabel}
                        </Typography>
                      </Stack>
                    );
                  }
                  if (c.autonomousRegions && c.autonomousRegions.length > 0) {
                    return (
                      <Stack spacing={0.5} alignItems="flex-start">
                        <Chip
                          size="small"
                          label={`👑 ${c.autonomousRegions.length} ${c.autonomousRegions.length === 1 ? "Territory" : "Territories"}`}
                          color="secondary"
                          variant="outlined"
                          sx={{
                            height: 24,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            backgroundColor: "rgba(236, 72, 153, 0.12)",
                          }}
                        />
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                          }}
                        >
                          {c.autonomousRegions.map((r) => r.name).join(", ")}
                        </Typography>
                      </Stack>
                    );
                  }
                  return (
                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary" }}
                    >
                      Sovereign State
                    </Typography>
                  );
                },
              },
            ]}
          />

          {/* 3. Tax System & Global Income Comparison */}
          <ComparisonSection
            title="Tax System & Global Income Regime"
            icon={<span style={{ fontSize: "1.2rem" }}>💰</span>}
            countries={selectedCountries}
            rows={[
              {
                label: "Tax Regime",
                render: (c) => {
                  const badge = getTaxBadgeConfig(c.tax);
                  return (
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Tooltip title={badge.tooltip} arrow>
                        <Chip
                          size="small"
                          icon={
                            <span
                              style={{
                                fontSize: "0.85rem",
                                marginLeft: "4px",
                              }}
                            >
                              {badge.icon}
                            </span>
                          }
                          label={c.tax?.systemLabel || badge.label}
                          variant="outlined"
                          sx={{
                            height: 24,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            backgroundColor: badge.backgroundColor,
                            borderColor: badge.borderColor,
                            color: badge.textColor,
                            "& .MuiChip-label": { px: 0.75 },
                          }}
                        />
                      </Tooltip>
                      {c.tax?.isZeroGlobalTax && (
                        <Chip
                          label="0% Global Tax ✨"
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            backgroundColor: "rgba(16, 185, 129, 0.2)",
                            color: "#6ee7b7",
                            border: "1px solid rgba(16, 185, 129, 0.4)",
                          }}
                        />
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Foreign Income Tax Rate",
                render: (c) => (
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 800,
                      color: c.tax?.isZeroGlobalTax
                        ? "#6ee7b7"
                        : "text.primary",
                    }}
                  >
                    {c.tax?.foreignIncomeTaxRate || "Standard Worldwide Rates"}
                  </Typography>
                ),
              },
              {
                label: "Local Personal Income Tax",
                render: (c) => (
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                      color:
                        c.tax?.personalIncomeTaxRate === "0%"
                          ? "#6ee7b7"
                          : "text.primary",
                    }}
                  >
                    {c.tax?.personalIncomeTaxRate || "Standard Progressive"}
                  </Typography>
                ),
              },
              {
                label: "Capital Gains Tax",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.tax?.capitalGainsTaxRate || "Varies by asset"}
                  </Typography>
                ),
              },
              {
                label: "Corporate Tax Rate",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.tax?.corporateTaxRate || "Standard Corporate Rates"}
                  </Typography>
                ),
              },
              {
                label: "Tax Residency Rules",
                render: (c) => {
                  if (!c.tax?.residencyRule) {
                    return (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        183-day rule or center of vital interests
                      </Typography>
                    );
                  }
                  return (
                    <Typography
                      variant="caption"
                      sx={{
                        color: "text.secondary",
                        lineHeight: 1.4,
                        display: "block",
                      }}
                    >
                      {c.tax.residencyRule}
                    </Typography>
                  );
                },
              },
              {
                label: "Regime Summary & Notes",
                render: (c) => (
                  <Stack spacing={0.5}>
                    {c.tax?.summary && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "text.secondary",
                          fontSize: "0.72rem",
                          lineHeight: 1.35,
                        }}
                      >
                        {c.tax.summary}
                      </Typography>
                    )}
                    {c.tax?.notes && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "warning.light",
                          fontSize: "0.68rem",
                          fontStyle: "italic",
                          lineHeight: 1.3,
                        }}
                      >
                        Note: {c.tax.notes}
                      </Typography>
                    )}
                  </Stack>
                ),
              },
            ]}
          />

          {/* 5. Aviation & Infrastructure */}
          <ComparisonSection
            title="Aviation & Airport Infrastructure"
            icon={<FlightIcon sx={{ color: "info.light" }} />}
            countries={selectedCountries}
            rows={[
              {
                label: "Active Airports",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatNumber(c.airports?.active ?? 0)}
                  </Typography>
                ),
              },
              {
                label: "Large Hubs",
                render: (c) => {
                  const majorAirports = c.airports?.majorAirports?.filter(
                    (a) => a.type === "large_airport",
                  );
                  return (
                    <Stack spacing={0.5}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {formatNumber(c.airports?.large ?? 0)}
                      </Typography>
                      {majorAirports && majorAirports.length > 0 && (
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary" }}
                        >
                          {majorAirports
                            .slice(0, 3)
                            .map((a) => a.iata || a.name)
                            .join(", ")}
                          {majorAirports.length > 3 ? "..." : ""}
                        </Typography>
                      )}
                    </Stack>
                  );
                },
              },
              {
                label: "Medium Airports",
                render: (c) => (
                  <Typography variant="body2">
                    {formatNumber(c.airports?.medium ?? 0)}
                  </Typography>
                ),
              },
              {
                label: "Small Airports",
                render: (c) => (
                  <Typography variant="body2">
                    {formatNumber(c.airports?.small ?? 0)}
                  </Typography>
                ),
              },
              {
                label: "Heliports",
                render: (c) => (
                  <Typography variant="body2">
                    {formatNumber(c.airports?.heliport ?? 0)}
                  </Typography>
                ),
              },
              {
                label: "Seaplane Bases",
                render: (c) => (
                  <Typography variant="body2">
                    {formatNumber(c.airports?.seaplane ?? 0)}
                  </Typography>
                ),
              },
              {
                label: "Scheduled Service",
                render: (c) => (
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatNumber(c.airports?.scheduled ?? 0)} airports
                  </Typography>
                ),
              },
            ]}
          />
        </Stack>
      )}

      {/* Snackbar feedback for copying link */}
      <Snackbar
        open={copiedSnackbar}
        autoHideDuration={3000}
        onClose={() => setCopiedSnackbar(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setCopiedSnackbar(false)}
          severity="success"
          variant="filled"
          sx={{ width: "100%", borderRadius: 2 }}
        >
          Comparison link copied to clipboard!
        </Alert>
      </Snackbar>
    </Container>
  );
}

interface RowDef {
  label: string;
  render: (country: UnifiedCountry) => React.ReactNode;
}

interface ComparisonSectionProps {
  title: string;
  icon: React.ReactNode;
  countries: UnifiedCountry[];
  rows: RowDef[];
}

function ComparisonSection({
  title,
  icon,
  countries,
  rows,
}: ComparisonSectionProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 3.5,
        backgroundColor: "rgba(30, 41, 59, 0.7)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(255, 255, 255, 0.1)",
        overflow: "hidden",
      }}
    >
      {/* Section Header */}
      <Box
        sx={{
          p: 2.5,
          backgroundColor: "rgba(15, 23, 42, 0.6)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          {icon}
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {title}
          </Typography>
        </Stack>
      </Box>

      {/* Rows */}
      <Box>
        {rows.map((row, rIdx) => (
          <Box
            key={row.label}
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: `200px repeat(${countries.length}, minmax(0, 1fr))`,
              },
              p: 2,
              backgroundColor:
                rIdx % 2 === 0 ? "transparent" : "rgba(255, 255, 255, 0.02)",
              borderBottom:
                rIdx === rows.length - 1
                  ? "none"
                  : "1px solid rgba(255, 255, 255, 0.05)",
              alignItems: "center",
              gap: { xs: 1.5, sm: 2 },
            }}
          >
            {/* Row Label */}
            <Typography
              variant="body2"
              sx={{
                fontWeight: 700,
                color: "text.secondary",
              }}
            >
              {row.label}
            </Typography>

            {/* Country Cells */}
            {countries.map((c) => (
              <Box key={c.code} sx={{ minWidth: 0 }}>
                {row.render(c)}
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
