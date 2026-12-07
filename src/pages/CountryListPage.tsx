import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ClearIcon from "@mui/icons-material/Clear";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchIcon from "@mui/icons-material/Search";
import SortByAlphaIcon from "@mui/icons-material/SortByAlpha";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Container,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useCountriesData } from "../api/countriesApi";
import CompareFloatingDock from "../components/compare/CompareFloatingDock";
import { getCountryEmoji } from "../utils/countryUtils";
import { matchesBlocQuery } from "../utils/blocUtils";
import { getTaxBadgeConfig, matchesTaxQuery } from "../utils/taxUtils";
import AppVersionBadge from "../components/layout/AppVersionBadge";
import { parseNaturalLanguageQuery } from "../utils/askAtlasEngine";
import NomadAdvisorModal from "../components/ai/NomadAdvisorModal";
import AskAtlasBanner from "../components/ai/AskAtlasBanner";
import { useDocumentTitle } from "../utils/useDocumentTitle";

const REGIONS = [
  "All",
  "Africa",
  "Americas",
  "Asia",
  "Europe",
  "Oceania",
  "Antarctic",
];

const MAX_COMPARE_COUNTRIES = 4;
const INITIAL_BATCH_SIZE = 36;
const LOAD_MORE_STEP = 36;

export default function CountryListPage() {
  const { data: countries = [], isLoading, isError } = useCountriesData();
  const navigate = useNavigate();

  useDocumentTitle({
    title: "World Countries Atlas – Economy, Taxes, Airports & Demographics",
    description:
      "Explore 240+ countries and territories: corporate & income tax rates, GDP & economic indicators, major airports, largest cities, and demographics.",
    keywords: [
      "countries",
      "world atlas",
      "country data",
      "corporate tax",
      "GDP rankings",
      "airports",
      "cities",
      "nomad guide",
    ],
    canonicalPath: "/",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [showLetterMap, setShowLetterMap] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH_SIZE);
  const [selectedCompareCodes, setSelectedCompareCodes] = useState<string[]>(
    [],
  );
  const [isNomadModalOpen, setIsNomadModalOpen] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Parse natural language semantic query with Ask Atlas
  const askAtlasResult = useMemo(() => {
    return parseNaturalLanguageQuery(searchTerm, countries);
  }, [searchTerm, countries]);

  // Compute country counts per alphabet letter
  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of countries) {
      const normalizedName = (c.name || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const firstChar = normalizedName.charAt(0).toUpperCase();
      if (firstChar >= "A" && firstChar <= "Z") {
        counts[firstChar] = (counts[firstChar] || 0) + 1;
      }
    }
    return counts;
  }, [countries]);

  // Reset pagination when filter/search/letter changes
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH_SIZE);
  }, [searchTerm, selectedRegion, selectedLetter]);

  const handleToggleCompare = (code: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    const upperCode = code.toUpperCase();
    if (selectedCompareCodes.includes(upperCode)) {
      setSelectedCompareCodes((prev) => prev.filter((c) => c !== upperCode));
    } else {
      if (selectedCompareCodes.length >= MAX_COMPARE_COUNTRIES) {
        return;
      }
      setSelectedCompareCodes((prev) => [...prev, upperCode]);
    }
  };

  const handleRemoveCompare = (code: string) => {
    setSelectedCompareCodes((prev) =>
      prev.filter((c) => c !== code.toUpperCase()),
    );
  };

  const handleClearCompare = () => {
    setSelectedCompareCodes([]);
  };

  const filteredCountries = useMemo(() => {
    let result = [...countries];

    // 1. If Ask Atlas recognized a natural language semantic query, use its intelligent match!
    if (askAtlasResult && askAtlasResult.isNaturalLanguage) {
      result = [...askAtlasResult.matchedCountries];
    } else {
      // 2. Standard Search Query
      const query = searchTerm.trim().toLowerCase();
      if (query) {
        result = result.filter(
          (c) =>
            c.name.toLowerCase().includes(query) ||
            (c.officialName && c.officialName.toLowerCase().includes(query)) ||
            c.code.toLowerCase().includes(query) ||
            (c.code3 && c.code3.toLowerCase().includes(query)) ||
            (c.capital && c.capital.toLowerCase().includes(query)) ||
            matchesTaxQuery(c, query) ||
            matchesBlocQuery(c, query) ||
            (c.cities?.some(
              (city) =>
                city.name.toLowerCase().includes(query) ||
                (city.adminName &&
                  city.adminName.toLowerCase().includes(query)),
            ) ??
              false) ||
            (c.poshNeighborhoods?.some(
              (n) =>
                n.name.toLowerCase().includes(query) ||
                n.city.toLowerCase().includes(query),
            ) ??
              false) ||
            (c.airports?.majorAirports?.some(
              (a) =>
                (a.iata && a.iata.toLowerCase().includes(query)) ||
                a.name.toLowerCase().includes(query),
            ) ??
              false),
        );
      }
    }

    // Filter by Alphabet Letter
    if (selectedLetter) {
      result = result.filter((c) => {
        const normalized = (c.name || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        return normalized.charAt(0).toUpperCase() === selectedLetter;
      });
    }

    // Filter by Region
    if (selectedRegion !== "All") {
      result = result.filter(
        (c) => c.region.toLowerCase() === selectedRegion.toLowerCase(),
      );
    }

    // Sort alphabetically by name
    result.sort((a, b) => a.name.localeCompare(b.name));

    return result;
  }, [countries, searchTerm, selectedLetter, selectedRegion, askAtlasResult]);

  const visibleCountries = useMemo(() => {
    return filteredCountries.slice(0, visibleCount);
  }, [filteredCountries, visibleCount]);

  const hasMore = visibleCount < filteredCountries.length;

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) =>
      Math.min(prev + LOAD_MORE_STEP, filteredCountries.length),
    );
  }, [filteredCountries.length]);

  // IntersectionObserver to auto-load more items seamlessly before reaching the bottom
  useEffect(() => {
    if (!hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: "350px" },
    );

    const el = sentinelRef.current;
    if (el) {
      observer.observe(el);
    }

    return () => {
      if (el) {
        observer.unobserve(el);
      }
    };
  }, [hasMore, handleLoadMore]);

  return (
    <Container
      maxWidth={false}
      sx={{
        maxWidth: 1720,
        py: { xs: 2, sm: 3 },
        px: { xs: 1.5, sm: 3 },
        pb: selectedCompareCodes.length > 0 ? 12 : { xs: 2.5, sm: 4 },
      }}
    >
      {/* Top Action Bar / Brand Header */}
      <Box
        component="header"
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: { xs: 2.5, sm: 3.5 },
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.03em",
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              fontSize: { xs: "1.5rem", sm: "1.85rem" },
              lineHeight: 1,
              userSelect: "none",
            }}
          >
            <Box component="span" sx={{ fontSize: "1.15em", lineHeight: 1 }}>
              🌍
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
              Countries
            </Box>
          </Typography>

          <AppVersionBadge />
        </Stack>

        {/* Navigation Action Buttons */}
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          flexWrap="wrap"
          gap={1}
        >
          <Button
            startIcon={<AutoAwesomeIcon />}
            variant="outlined"
            onClick={() => setIsNomadModalOpen(true)}
            sx={{
              borderRadius: 3,
              borderColor: "rgba(168, 85, 247, 0.45)",
              backgroundColor: "rgba(168, 85, 247, 0.12)",
              color: "#c084fc",
              px: 2.2,
              py: 0.75,
              fontSize: "0.85rem",
              fontWeight: 800,
              boxShadow: "0 0 16px -2px rgba(168, 85, 247, 0.2)",
              "&:hover": {
                borderColor: "#c084fc",
                backgroundColor: "rgba(168, 85, 247, 0.22)",
              },
            }}
          >
            NomadAI
          </Button>

          <Button
            component={RouterLink}
            to="/rankings"
            startIcon={<EmojiEventsIcon />}
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderColor: "rgba(245, 158, 11, 0.4)",
              backgroundColor: "rgba(245, 158, 11, 0.08)",
              color: "#fbbf24",
              px: 2.5,
              py: 0.75,
              fontSize: "0.85rem",
              fontWeight: 700,
              "&:hover": {
                borderColor: "#fbbf24",
                backgroundColor: "rgba(245, 158, 11, 0.18)",
              },
            }}
          >
            Rankings
          </Button>

          <Button
            component={RouterLink}
            to="/tax-atlas"
            startIcon={<AccountBalanceIcon />}
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderColor: "rgba(168, 85, 247, 0.4)",
              backgroundColor: "rgba(168, 85, 247, 0.08)",
              color: "#c084fc",
              px: 2.5,
              py: 0.75,
              fontSize: "0.85rem",
              fontWeight: 700,
              "&:hover": {
                borderColor: "#c084fc",
                backgroundColor: "rgba(168, 85, 247, 0.18)",
              },
            }}
          >
            Tax Atlas
          </Button>

          <Button
            component={RouterLink}
            to="/compare"
            startIcon={<CompareArrowsIcon />}
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderColor: "rgba(99, 102, 241, 0.4)",
              backgroundColor: "rgba(99, 102, 241, 0.1)",
              color: "primary.light",
              px: 2.5,
              py: 0.75,
              fontSize: "0.85rem",
              fontWeight: 700,
              "&:hover": {
                borderColor: "primary.light",
                backgroundColor: "rgba(99, 102, 241, 0.2)",
              },
            }}
          >
            Compare Countries
          </Button>
        </Stack>
      </Box>

      {/* Search and Filter Section */}
      <Box sx={{ mb: 4, width: "100%" }}>
        <Stack spacing={2}>
          {/* Search Bar + Find Letter Button */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems="center"
          >
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Search countries, or ask anything (e.g. '0% tax countries with major airports', 'NATO not in EU')..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "text.secondary" }} />
                  </InputAdornment>
                ),
                endAdornment: searchTerm ? (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Clear search"
                      onClick={() => setSearchTerm("")}
                      edge="end"
                      size="small"
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
                sx: {
                  borderRadius: 3.5,
                  backgroundColor: "rgba(30, 41, 59, 0.7)",
                  backdropFilter: "blur(12px)",
                  fontSize: "0.95rem",
                  "& fieldset": {
                    borderColor: "rgba(255, 255, 255, 0.12)",
                  },
                  "&:hover fieldset": {
                    borderColor: "primary.light",
                  },
                },
              }}
            />

            <Button
              variant={
                showLetterMap || selectedLetter ? "contained" : "outlined"
              }
              color={selectedLetter ? "secondary" : "primary"}
              onClick={() => setShowLetterMap((prev) => !prev)}
              startIcon={<SortByAlphaIcon />}
              sx={{
                height: { xs: 44, sm: 52 },
                px: 2.5,
                borderRadius: 3.5,
                whiteSpace: "nowrap",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.9rem",
                flexShrink: 0,
                width: { xs: "100%", sm: "auto" },
                ...(showLetterMap || selectedLetter
                  ? {
                      backgroundColor: selectedLetter
                        ? "#a855f7"
                        : "primary.main",
                      color: "#fff",
                      boxShadow: selectedLetter
                        ? "0 0 16px -2px rgba(168, 85, 247, 0.4)"
                        : "0 0 16px -2px rgba(99, 102, 241, 0.4)",
                      "&:hover": {
                        backgroundColor: selectedLetter
                          ? "#9333ea"
                          : "primary.dark",
                      },
                    }
                  : {
                      borderColor: "rgba(255, 255, 255, 0.15)",
                      backgroundColor: "rgba(30, 41, 59, 0.7)",
                      color: "text.primary",
                      "&:hover": {
                        borderColor: "primary.light",
                        backgroundColor: "rgba(30, 41, 59, 0.9)",
                      },
                    }),
              }}
            >
              {selectedLetter ? `Letter: ${selectedLetter}` : "Find A–Z"}
            </Button>
          </Stack>

          {/* Alphabets Letter Map Panel */}
          <Collapse in={showLetterMap}>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 3.5,
                backgroundColor: "rgba(15, 23, 42, 0.8)",
                backdropFilter: "blur(16px)",
                borderColor: "rgba(168, 85, 247, 0.25)",
                boxShadow: "0 8px 32px -4px rgba(0, 0, 0, 0.4)",
              }}
            >
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <SortByAlphaIcon sx={{ fontSize: 18, color: "#c084fc" }} />
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: "text.primary" }}
                    >
                      Alphabet Letter Map
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: "text.secondary" }}
                    >
                      (Filter countries starting with letter)
                    </Typography>
                  </Stack>

                  {selectedLetter && (
                    <Button
                      size="small"
                      color="secondary"
                      onClick={() => setSelectedLetter(null)}
                      sx={{
                        textTransform: "none",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        py: 0.25,
                      }}
                    >
                      Clear Letter Filter
                    </Button>
                  )}
                </Stack>

                {/* Letter Buttons Grid */}
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 0.75,
                    justifyContent: "center",
                  }}
                >
                  <Chip
                    label="All"
                    clickable
                    onClick={() => setSelectedLetter(null)}
                    color={selectedLetter === null ? "primary" : "default"}
                    variant={selectedLetter === null ? "filled" : "outlined"}
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      borderRadius: 2,
                      px: 0.5,
                      borderColor:
                        selectedLetter === null
                          ? "primary.main"
                          : "rgba(255, 255, 255, 0.12)",
                      backgroundColor:
                        selectedLetter === null
                          ? "primary.main"
                          : "rgba(30, 41, 59, 0.5)",
                    }}
                  />

                  {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => {
                    const count = letterCounts[letter] || 0;
                    const isSelected = selectedLetter === letter;
                    const isDisabled = count === 0;

                    return (
                      <Tooltip
                        key={letter}
                        title={
                          isDisabled
                            ? `No countries start with ${letter}`
                            : `${count} countr${count === 1 ? "y" : "ies"} starting with ${letter}`
                        }
                        arrow
                      >
                        <span>
                          <Chip
                            label={`${letter}${count > 0 ? ` (${count})` : ""}`}
                            clickable={!isDisabled}
                            disabled={isDisabled}
                            onClick={() =>
                              setSelectedLetter((prev) =>
                                prev === letter ? null : letter,
                              )
                            }
                            color={isSelected ? "secondary" : "default"}
                            variant={isSelected ? "filled" : "outlined"}
                            sx={{
                              fontWeight: isSelected ? 800 : 600,
                              fontSize: "0.8rem",
                              borderRadius: 2,
                              minWidth: 42,
                              opacity: isDisabled ? 0.35 : 1,
                              borderColor: isSelected
                                ? "#a855f7"
                                : "rgba(255, 255, 255, 0.12)",
                              backgroundColor: isSelected
                                ? "#a855f7"
                                : "rgba(30, 41, 59, 0.5)",
                              "&:hover": {
                                backgroundColor: isSelected
                                  ? "#9333ea"
                                  : !isDisabled
                                    ? "rgba(168, 85, 247, 0.15)"
                                    : undefined,
                                borderColor: !isDisabled
                                  ? "#c084fc"
                                  : undefined,
                              },
                            }}
                          />
                        </span>
                      </Tooltip>
                    );
                  })}
                </Box>
              </Stack>
            </Paper>
          </Collapse>

          {/* Active Filter Summary Bar if letter is active */}
          {selectedLetter && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              justifyContent="center"
            >
              <Chip
                label={`Filtered: Starts with "${selectedLetter}" (${filteredCountries.length} countries)`}
                onDelete={() => setSelectedLetter(null)}
                color="secondary"
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  borderRadius: 2,
                  borderColor: "#a855f7",
                  backgroundColor: "rgba(168, 85, 247, 0.12)",
                }}
              />
            </Stack>
          )}

          {/* Ask Atlas AI Semantic Query Banner */}
          <AskAtlasBanner
            result={askAtlasResult}
            onClear={() => setSearchTerm("")}
            matchCount={filteredCountries.length}
          />

          {/* Region Filter Chips */}
          <Stack
            direction="row"
            flexWrap="wrap"
            justifyContent="center"
            gap={1}
          >
            {REGIONS.map((region) => {
              const isActive = selectedRegion === region;
              return (
                <Chip
                  key={region}
                  label={region}
                  clickable
                  onClick={() => setSelectedRegion(region)}
                  color={isActive ? "primary" : "default"}
                  variant={isActive ? "filled" : "outlined"}
                  sx={{
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    py: 2,
                    px: 0.5,
                    borderRadius: 2.5,
                    borderColor: isActive
                      ? "primary.main"
                      : "rgba(255, 255, 255, 0.1)",
                    backgroundColor: isActive
                      ? "primary.main"
                      : "rgba(30, 41, 59, 0.5)",
                    "&:hover": {
                      backgroundColor: isActive
                        ? "primary.dark"
                        : "rgba(30, 41, 59, 0.8)",
                    },
                  }}
                />
              );
            })}
          </Stack>
        </Stack>
      </Box>

      {/* Main Grid Content */}
      <Box component="main" sx={{ width: "100%" }}>
        {isLoading && countries.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 8,
              textAlign: "center",
              borderRadius: 4,
              backgroundColor: "rgba(30, 41, 59, 0.3)",
              borderStyle: "dashed",
            }}
          >
            <Stack spacing={2} alignItems="center">
              <CircularProgress color="primary" />
              <Typography color="text.secondary">
                Loading country details...
              </Typography>
            </Stack>
          </Paper>
        ) : isError && countries.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 6,
              textAlign: "center",
              borderRadius: 4,
              backgroundColor: "rgba(30, 41, 59, 0.3)",
              borderStyle: "dashed",
            }}
          >
            <Stack spacing={1.5} alignItems="center">
              <WarningAmberIcon sx={{ fontSize: 48, color: "warning.main" }} />
              <Typography variant="h5" component="h2">
                Unable to load country details
              </Typography>
              <Typography color="text.secondary">
                Please check your network connection and try again.
              </Typography>
            </Stack>
          </Paper>
        ) : filteredCountries.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 6,
              textAlign: "center",
              borderRadius: 4,
              backgroundColor: "rgba(30, 41, 59, 0.3)",
              borderStyle: "dashed",
            }}
          >
            <Stack spacing={2} alignItems="center">
              <Typography sx={{ fontSize: "3rem" }}>🏳️</Typography>
              <Typography variant="h5" component="h2">
                No matching countries found
              </Typography>
              <Typography color="text.secondary">
                Try adjusting your search criteria or region filter.
              </Typography>
              <Button
                variant="contained"
                startIcon={<ReplayIcon />}
                onClick={() => {
                  setSearchTerm("");
                  setSelectedRegion("All");
                  setSelectedLetter(null);
                }}
              >
                Reset Filters
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Box sx={{ width: "100%" }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  sm: "repeat(3, 1fr)",
                  md: "repeat(4, 1fr)",
                  lg: "repeat(6, 1fr)",
                  xl: "repeat(8, 1fr)",
                },
                gap: 1.25,
              }}
            >
              {visibleCountries.map((country) => {
                const codeLower = country.code.toLowerCase();
                const flagUrl = `https://flagcdn.com/w320/${codeLower}.png`;
                const isCompared = selectedCompareCodes.includes(
                  country.code.toUpperCase(),
                );
                const taxBadge = getTaxBadgeConfig(country.tax);

                return (
                  <Card
                    key={country.code}
                    variant="outlined"
                    sx={{
                      borderRadius: 2.5,
                      position: "relative",
                      borderColor: isCompared
                        ? "primary.main"
                        : "rgba(255, 255, 255, 0.08)",
                      boxShadow: isCompared
                        ? "0 0 0 1.5px rgba(99, 102, 241, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)"
                        : "none",
                      transition:
                        "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.2s",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        borderColor: "primary.light",
                        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
                      },
                    }}
                  >
                    {/* Compare Toggle Button */}
                    <Tooltip
                      title={
                        isCompared
                          ? `Remove ${country.name} from compare`
                          : `Compare ${country.name}`
                      }
                      arrow
                    >
                      <IconButton
                        size="small"
                        onClick={(e) => handleToggleCompare(country.code, e)}
                        sx={{
                          position: "absolute",
                          top: 5,
                          right: 5,
                          zIndex: 2,
                          p: 0.4,
                          borderRadius: 1.5,
                          backgroundColor: isCompared
                            ? "primary.main"
                            : "rgba(15, 23, 42, 0.75)",
                          backdropFilter: "blur(8px)",
                          color: isCompared ? "#ffffff" : "text.secondary",
                          border: "1px solid",
                          borderColor: isCompared
                            ? "primary.light"
                            : "rgba(255, 255, 255, 0.15)",
                          "&:hover": {
                            backgroundColor: isCompared
                              ? "primary.dark"
                              : "rgba(99, 102, 241, 0.6)",
                            color: "#ffffff",
                            borderColor: "primary.main",
                            transform: "scale(1.08)",
                          },
                        }}
                      >
                        <CompareArrowsIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>

                    <CardActionArea
                      onClick={() =>
                        navigate(`/country/${country.code.toLowerCase()}`)
                      }
                      title={`${country.name} (${country.code})`}
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "stretch",
                        justifyContent: "flex-start",
                      }}
                    >
                      {/* Flag Media Wrapper */}
                      <Box
                        sx={{
                          position: "relative",
                          width: "100%",
                          aspectRatio: "16 / 10",
                          minHeight: 70,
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
                          loading="lazy"
                          sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            transition: "transform 0.3s ease",
                            "&:hover": {
                              transform: "scale(1.05)",
                            },
                          }}
                          onError={(
                            e: React.SyntheticEvent<HTMLImageElement>,
                          ) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <Typography
                          sx={{
                            position: "absolute",
                            fontSize: "2.2rem",
                            zIndex: 0,
                            pointerEvents: "none",
                          }}
                        >
                          {getCountryEmoji(country.code)}
                        </Typography>
                      </Box>

                      {/* Card Content Info */}
                      <CardContent
                        sx={{
                          p: 1,
                          "&:last-child": { pb: 1 },
                          backgroundColor: "rgba(15, 23, 42, 0.6)",
                          flexGrow: 1,
                          display: "flex",
                          flexDirection: "column",
                          gap: 0.25,
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          gap={0.5}
                        >
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.85rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={country.name}
                          >
                            {country.name}
                          </Typography>
                          <Chip
                            size="small"
                            label={country.code}
                            sx={{
                              height: 18,
                              fontSize: "0.65rem",
                              fontWeight: 700,
                              backgroundColor: "rgba(99, 102, 241, 0.2)",
                              color: "primary.light",
                              border: "1px solid rgba(99, 102, 241, 0.3)",
                              borderRadius: 1,
                              "& .MuiChip-label": { px: 0.5 },
                            }}
                          />
                        </Stack>

                        {country.capital && country.capital !== "N/A" && (
                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              fontSize: "0.75rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={`Capital: ${country.capital}`}
                          >
                            🏛️ {country.capital}
                          </Typography>
                        )}

                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                            fontWeight: 500,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            mt: 0.25,
                          }}
                          title={country.region}
                        >
                          {country.region}
                        </Typography>

                        {country.airports && country.airports.active > 0 && (
                          <Typography
                            variant="caption"
                            sx={{
                              color: "rgba(148, 163, 184, 0.85)",
                              fontSize: "0.68rem",
                              fontWeight: 500,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                              mt: 0.2,
                            }}
                            title={`${country.airports.active.toLocaleString()} active airports${country.airports.large > 0 ? ` (${country.airports.large} major hubs)` : ""}`}
                          >
                            <span>✈️</span>
                            {country.airports.active.toLocaleString()} airports
                          </Typography>
                        )}

                        <Stack
                          direction="row"
                          flexWrap="wrap"
                          gap={0.5}
                          sx={{ mt: 0.3 }}
                        >
                          {country.tax && (
                            <Tooltip
                              title={`${country.tax.systemLabel} • Foreign: ${country.tax.foreignIncomeTaxRate}`}
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    {taxBadge.icon}
                                  </span>
                                }
                                label={taxBadge.shortLabel}
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 700,
                                  backgroundColor: taxBadge.backgroundColor,
                                  color: taxBadge.textColor,
                                  border: `1px solid ${taxBadge.borderColor}`,
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isG7 && (
                            <Tooltip
                              title="Group of Seven (G7) & G20 Member State"
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🏛️
                                  </span>
                                }
                                label="G7"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(99, 102, 241, 0.2)",
                                  color: "#a5b4fc",
                                  border: "1px solid rgba(99, 102, 241, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isG20 && !country.blocs?.isG7 && (
                            <Tooltip
                              title="Group of Twenty (G20) Member State"
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🌐
                                  </span>
                                }
                                label="G20"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(14, 165, 233, 0.2)",
                                  color: "#38bdf8",
                                  border: "1px solid rgba(14, 165, 233, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isG20Guest && (
                            <Tooltip title="G20 Permanent Guest Invitee" arrow>
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🌐
                                  </span>
                                }
                                label="G20 Guest"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(245, 158, 11, 0.2)",
                                  color: "#fcd34d",
                                  border: "1px solid rgba(245, 158, 11, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isGCC && (
                            <Tooltip
                              title="Gulf Cooperation Council (GCC) Member State"
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🤝
                                  </span>
                                }
                                label="GCC"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(16, 185, 129, 0.2)",
                                  color: "#6ee7b7",
                                  border: "1px solid rgba(16, 185, 129, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isEU && (
                            <Tooltip
                              title="European Union (EU) Member State"
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🇪🇺
                                  </span>
                                }
                                label="EU"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(59, 130, 246, 0.2)",
                                  color: "#93c5fd",
                                  border: "1px solid rgba(59, 130, 246, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isNATO && (
                            <Tooltip
                              title="North Atlantic Treaty Organization (NATO) Allied Member"
                              arrow
                            >
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🛡️
                                  </span>
                                }
                                label="NATO"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(99, 102, 241, 0.2)",
                                  color: "#a5b4fc",
                                  border: "1px solid rgba(99, 102, 241, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isBRICS && (
                            <Tooltip title="BRICS+ Member State" arrow>
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🪙
                                  </span>
                                }
                                label="BRICS+"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(245, 158, 11, 0.2)",
                                  color: "#fcd34d",
                                  border: "1px solid rgba(245, 158, 11, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isOECD && (
                            <Tooltip title="OECD Member State" arrow>
                              <Chip
                                size="small"
                                icon={
                                  <span
                                    style={{
                                      fontSize: "0.65rem",
                                      marginLeft: 3,
                                    }}
                                  >
                                    🌐
                                  </span>
                                }
                                label="OECD"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 800,
                                  backgroundColor: "rgba(20, 184, 166, 0.2)",
                                  color: "#5eead4",
                                  border: "1px solid rgba(20, 184, 166, 0.45)",
                                  borderRadius: 1,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Tooltip>
                          )}

                          {country.blocs?.isSchengen &&
                            !country.blocs?.isEU && (
                              <Tooltip
                                title="Schengen Area Associated State"
                                arrow
                              >
                                <Chip
                                  size="small"
                                  icon={
                                    <span
                                      style={{
                                        fontSize: "0.65rem",
                                        marginLeft: 3,
                                      }}
                                    >
                                      🛂
                                    </span>
                                  }
                                  label="Schengen"
                                  sx={{
                                    height: 18,
                                    fontSize: "0.65rem",
                                    fontWeight: 800,
                                    backgroundColor: "rgba(6, 182, 212, 0.2)",
                                    color: "#67e8f9",
                                    border: "1px solid rgba(6, 182, 212, 0.45)",
                                    borderRadius: 1,
                                    "& .MuiChip-label": { px: 0.5 },
                                  }}
                                />
                              </Tooltip>
                            )}
                        </Stack>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                );
              })}
            </Box>

            {/* Infinite Scroll Sentinel & Load More UI */}
            <Box sx={{ mt: 3.5, mb: 2, textAlign: "center" }}>
              {/* Invisible sentinel observed by IntersectionObserver */}
              <div ref={sentinelRef} style={{ height: 1, width: "100%" }} />

              {hasMore ? (
                <Stack spacing={1.5} alignItems="center">
                  <Button
                    variant="outlined"
                    onClick={handleLoadMore}
                    sx={{
                      borderRadius: 3,
                      borderColor: "rgba(99, 102, 241, 0.4)",
                      backgroundColor: "rgba(99, 102, 241, 0.08)",
                      color: "primary.light",
                      px: 3,
                      py: 1,
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      "&:hover": {
                        borderColor: "primary.main",
                        backgroundColor: "rgba(99, 102, 241, 0.2)",
                      },
                    }}
                  >
                    Load More Countries ({visibleCountries.length} of{" "}
                    {filteredCountries.length})
                  </Button>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", fontSize: "0.75rem" }}
                  >
                    Scroll down to automatically load more
                  </Typography>
                </Stack>
              ) : filteredCountries.length > INITIAL_BATCH_SIZE ? (
                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontWeight: 600,
                    fontSize: "0.8rem",
                    letterSpacing: "0.02em",
                  }}
                >
                  ✓ Showing all {filteredCountries.length} countries
                </Typography>
              ) : null}
            </Box>
          </Box>
        )}
      </Box>

      {/* Floating Compare Selection Dock */}
      <CompareFloatingDock
        selectedCodes={selectedCompareCodes}
        allCountries={countries}
        onRemove={handleRemoveCompare}
        onClear={handleClearCompare}
      />

      {/* NomadAI Relocation & Expat Matchmaker Modal */}
      <NomadAdvisorModal
        open={isNomadModalOpen}
        onClose={() => setIsNomadModalOpen(false)}
        countries={countries}
        onAddToCompare={handleToggleCompare}
      />
    </Container>
  );
}
