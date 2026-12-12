import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ClearIcon from "@mui/icons-material/Clear";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExploreIcon from "@mui/icons-material/Explore";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import MapIcon from "@mui/icons-material/Map";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SearchIcon from "@mui/icons-material/Search";
import TerrainIcon from "@mui/icons-material/Terrain";
import VerifiedIcon from "@mui/icons-material/Verified";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { useCountriesData } from "../api/countriesApi";
import { UnifiedCountry } from "../types/country";
import AppVersionBadge from "../components/layout/AppVersionBadge";
import { getCountryEmoji } from "../utils/countryUtils";
import { getNptBadgeConfig } from "../utils/nptUtils";
import { getTaxBadgeConfig } from "../utils/taxUtils";
import { formatCoastline } from "../data/coastlineData";
import {
  getGradeBadgeConfig,
  getOutlookBadgeConfig,
  getRatingTierDescription,
} from "../utils/creditRatingUtils";
import {
  getG7BadgeConfig,
  getG20BadgeConfig,
  getGCCBadgeConfig,
  getEUBadgeConfig,
  getSchengenBadgeConfig,
  getEurozoneBadgeConfig,
  getNATOBadgeConfig,
  getBRICSBadgeConfig,
  getOECDBadgeConfig,
} from "../utils/blocUtils";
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
  formatLiteracyRate,
  formatTaxRevenue,
  formatFertilityRate,
  formatUrbanPopulation,
  formatGini,
  formatMobileSubscriptions,
  getGdpRank,
  getPppRank,
} from "../utils/gdpUtils";
import { formatPm25, getAqiBadgeConfig } from "../utils/airQualityUtils";
import { SectorPieChart } from "../components/economy/SectorPieChart";
import { EconomicSystemBars } from "../components/economy/EconomicSystemBars";
import { LargestCitiesSection } from "../components/cities/LargestCitiesSection";
import { PoshNeighborhoodsSection } from "../components/neighborhoods/PoshNeighborhoodsSection";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export default function CountryDetailPage() {
  const { countryCode = "" } = useParams<{ countryCode: string }>();
  const navigate = useNavigate();
  const { data: countries = [], isLoading } = useCountriesData();

  const [airportSearch, setAirportSearch] = useState("");
  const [showAllAirports, setShowAllAirports] = useState(false);

  // Scroll to top and reset airport state when country changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setAirportSearch("");
    setShowAllAirports(false);
  }, [countryCode]);

  // Map of 3-letter ISO code -> Country for border links
  const code3ToCountryMap = useMemo(() => {
    const map = new Map<string, UnifiedCountry>();
    countries.forEach((c) => {
      if (c.code3) {
        map.set(c.code3.toUpperCase(), c);
      }
    });
    return map;
  }, [countries]);

  const country = useMemo(() => {
    const target = countryCode.trim().toUpperCase();
    if (!target) return null;
    return (
      countries.find(
        (c) =>
          c.code.toUpperCase() === target ||
          (c.code3 && c.code3.toUpperCase() === target),
      ) || null
    );
  }, [countries, countryCode]);

  useDocumentTitle({
    title: country
      ? `${country.name} – Economy, Taxes, Airports & Overview`
      : "Country Details",
    description: country
      ? `Explore ${country.name} (${country.code}): Capital ${country.capital || "N/A"}, population ${country.population.toLocaleString()}, corporate tax ${country.tax?.corporateTaxRate !== undefined ? `${country.tax.corporateTaxRate}%` : "data"}, GDP, airports, and major cities.`
      : undefined,
    keywords: country
      ? [
          country.name,
          country.officialName || "",
          country.code,
          country.capital || "",
          country.region,
          "taxes",
          "airports",
          "economy",
          "GDP",
        ].filter(Boolean)
      : undefined,
    canonicalPath: `/country/${countryCode.toLowerCase()}`,
  });

  const filteredMajorAirports = useMemo(() => {
    if (!country?.airports?.majorAirports) return [];
    const list = country.airports.majorAirports;
    const query = airportSearch.trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (a) =>
        a.name.toLowerCase().includes(query) ||
        (a.iata && a.iata.toLowerCase().includes(query)) ||
        (a.icao && a.icao.toLowerCase().includes(query)) ||
        (a.municipality && a.municipality.toLowerCase().includes(query)),
    );
  }, [country?.airports?.majorAirports, airportSearch]);

  const displayedAirports = useMemo(() => {
    if (airportSearch.trim() || showAllAirports) {
      return filteredMajorAirports;
    }
    return filteredMajorAirports.slice(0, 12);
  }, [filteredMajorAirports, airportSearch, showAllAirports]);

  if (isLoading && countries.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Paper
          variant="outlined"
          sx={{
            p: 8,
            textAlign: "center",
            borderRadius: 4,
            backgroundColor: "rgba(30, 41, 59, 0.3)",
          }}
        >
          <Stack spacing={2} alignItems="center">
            <CircularProgress color="primary" />
            <Typography color="text.secondary">
              Loading country details...
            </Typography>
          </Stack>
        </Paper>
      </Container>
    );
  }

  if (!country) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Button
              component={RouterLink}
              to="/"
              startIcon={<ArrowBackIcon />}
              variant="outlined"
            >
              Back to all countries
            </Button>
          </Box>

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
              <ExploreIcon sx={{ fontSize: 64, color: "text.secondary" }} />
              <Typography variant="h4" component="h2">
                Country Not Found
              </Typography>
              <Typography color="text.secondary">
                We couldn&apos;t find a country matching &ldquo;{countryCode}
                &rdquo;.
              </Typography>
              <Button variant="contained" onClick={() => navigate("/")}>
                Explore Countries
              </Button>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    );
  }

  const codeLower = country.code.toLowerCase();
  const flagUrl = `https://flagcdn.com/w640/${codeLower}.png`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(country.name)}`;
  const wikipediaUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(country.name)}`;
  const nptBadge = getNptBadgeConfig(country.npt);
  const taxBadge = getTaxBadgeConfig(country.tax);
  const g7Badge = getG7BadgeConfig();
  const g20Badge = getG20BadgeConfig(country.blocs?.isG20Guest);
  const gccBadge = getGCCBadgeConfig();
  const euBadge = getEUBadgeConfig();
  const schengenBadge = getSchengenBadgeConfig();
  const eurozoneBadge = getEurozoneBadgeConfig();
  const natoBadge = getNATOBadgeConfig();
  const bricsBadge = getBRICSBadgeConfig();
  const oecdBadge = getOECDBadgeConfig();
  const creditGradeBadge = getGradeBadgeConfig(
    country.creditRatings?.overallGrade,
    country.creditRatings?.isInvestmentGrade,
  );
  const gdpRank = useMemo(
    () => (country ? getGdpRank(countries, country.code) : null),
    [countries, country],
  );
  const pppRank = useMemo(
    () => (country ? getPppRank(countries, country.code) : null),
    [countries, country],
  );

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2.5, sm: 4 } }}>
      <Stack spacing={3}>
        {/* Navigation Bar */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          gap={1.5}
        >
          <Button
            component={RouterLink}
            to="/"
            startIcon={<ArrowBackIcon />}
            variant="outlined"
            sx={{
              px: 2.5,
              py: 1,
              backgroundColor: "rgba(30, 41, 59, 0.7)",
              borderColor: "rgba(255, 255, 255, 0.1)",
              "&:hover": {
                borderColor: "primary.main",
                backgroundColor: "rgba(99, 102, 241, 0.15)",
              },
            }}
          >
            Back to all countries
          </Button>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <AppVersionBadge compact />
            <Button
              component={RouterLink}
              to={`/compare?c=${country.code}`}
              startIcon={<CompareArrowsIcon />}
              variant="outlined"
              sx={{
                px: 2.5,
                py: 1,
                borderColor: "rgba(99, 102, 241, 0.5)",
                backgroundColor: "rgba(99, 102, 241, 0.1)",
                color: "primary.light",
                fontWeight: 700,
                "&:hover": {
                  borderColor: "primary.light",
                  backgroundColor: "rgba(99, 102, 241, 0.25)",
                },
              }}
            >
              Compare {country.name}
            </Button>
          </Stack>
        </Stack>

        {/* Hero Card */}
        <Card
          variant="outlined"
          sx={{
            borderRadius: 4,
            overflow: "hidden",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.35)",
          }}
        >
          <Grid container>
            {/* Flag & Coat of Arms Showcase */}
            <Grid
              size={{ xs: 12, md: 5 }}
              sx={{
                position: "relative",
                backgroundColor: "#020617",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 240,
                p: 3,
                borderRight: { md: "1px solid rgba(255, 255, 255, 0.08)" },
                borderBottom: {
                  xs: "1px solid rgba(255, 255, 255, 0.08)",
                  md: "none",
                },
              }}
            >
              <Box
                component="img"
                src={flagUrl}
                alt={`Flag of ${country.name}`}
                sx={{
                  maxWidth: "100%",
                  maxHeight: 200,
                  objectFit: "contain",
                  borderRadius: 2,
                  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
                }}
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  e.currentTarget.style.display = "none";
                }}
              />

              {country.coatOfArms && (
                <Paper
                  variant="outlined"
                  title="Official Coat of Arms"
                  sx={{
                    position: "absolute",
                    bottom: 16,
                    right: 16,
                    width: 60,
                    height: 60,
                    p: 0.5,
                    borderRadius: 2,
                    backgroundColor: "rgba(15, 23, 42, 0.85)",
                    backdropFilter: "blur(8px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Box
                    component="img"
                    src={country.coatOfArms}
                    alt={`Coat of arms of ${country.name}`}
                    sx={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      objectFit: "contain",
                    }}
                  />
                </Paper>
              )}
            </Grid>

            {/* Hero Main Info */}
            <Grid size={{ xs: 12, md: 7 }}>
              <CardContent
                sx={{
                  p: { xs: 2.5, sm: 3.5 },
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 2.5,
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
                    <Typography
                      variant="h4"
                      component="h1"
                      sx={{
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                    >
                      <span>{getCountryEmoji(country.code)}</span>
                      {country.name}
                    </Typography>

                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      flexWrap="wrap"
                      gap={0.75}
                    >
                      {country.unMember && (
                        <Chip
                          icon={
                            <VerifiedIcon
                              sx={{ fontSize: "1rem !important" }}
                            />
                          }
                          label="UN Member"
                          color="info"
                          variant="outlined"
                          size="small"
                          sx={{ fontWeight: 700 }}
                        />
                      )}

                      {country.npt && (
                        <Tooltip title={nptBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {nptBadge.icon}
                              </span>
                            }
                            label={nptBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: nptBadge.backgroundColor,
                              border: `1px solid ${nptBadge.borderColor}`,
                              color: nptBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.tax && (
                        <Tooltip title={taxBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {taxBadge.icon}
                              </span>
                            }
                            label={taxBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: taxBadge.backgroundColor,
                              border: `1px solid ${taxBadge.borderColor}`,
                              color: taxBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.creditRatings && (
                        <Tooltip
                          title={`Sovereign Credit Rating: ${creditGradeBadge.label} • Average Score: ${country.creditRatings.averageScore || "N/A"}/21 (S&P: ${country.creditRatings.sp?.rating || "NR"}, Moody's: ${country.creditRatings.moodys?.rating || "NR"}, Fitch: ${country.creditRatings.fitch?.rating || "NR"})`}
                          arrow
                        >
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {creditGradeBadge.icon}
                              </span>
                            }
                            label={`${creditGradeBadge.shortLabel}${country.creditRatings.sp?.rating ? ` (${country.creditRatings.sp.rating})` : country.creditRatings.moodys?.rating ? ` (${country.creditRatings.moodys.rating})` : ""}`}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: creditGradeBadge.bg,
                              border: `1px solid ${creditGradeBadge.border}`,
                              color: creditGradeBadge.color,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isG7 && (
                        <Tooltip title={g7Badge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {g7Badge.icon}
                              </span>
                            }
                            label={g7Badge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: g7Badge.backgroundColor,
                              border: `1px solid ${g7Badge.borderColor}`,
                              color: g7Badge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {(country.blocs?.isG20 || country.blocs?.isG20Guest) && (
                        <Tooltip title={g20Badge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {g20Badge.icon}
                              </span>
                            }
                            label={g20Badge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: g20Badge.backgroundColor,
                              border: `1px solid ${g20Badge.borderColor}`,
                              color: g20Badge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isGCC && (
                        <Tooltip title={gccBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {gccBadge.icon}
                              </span>
                            }
                            label={gccBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: gccBadge.backgroundColor,
                              border: `1px solid ${gccBadge.borderColor}`,
                              color: gccBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isEU && (
                        <Tooltip title={euBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {euBadge.icon}
                              </span>
                            }
                            label={euBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: euBadge.backgroundColor,
                              border: `1px solid ${euBadge.borderColor}`,
                              color: euBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isSchengen && (
                        <Tooltip title={schengenBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {schengenBadge.icon}
                              </span>
                            }
                            label={schengenBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: schengenBadge.backgroundColor,
                              border: `1px solid ${schengenBadge.borderColor}`,
                              color: schengenBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isEurozone && (
                        <Tooltip title={eurozoneBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {eurozoneBadge.icon}
                              </span>
                            }
                            label={eurozoneBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: eurozoneBadge.backgroundColor,
                              border: `1px solid ${eurozoneBadge.borderColor}`,
                              color: eurozoneBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isNATO && (
                        <Tooltip title={natoBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {natoBadge.icon}
                              </span>
                            }
                            label={natoBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: natoBadge.backgroundColor,
                              border: `1px solid ${natoBadge.borderColor}`,
                              color: natoBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isBRICS && (
                        <Tooltip title={bricsBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {bricsBadge.icon}
                              </span>
                            }
                            label={bricsBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: bricsBadge.backgroundColor,
                              border: `1px solid ${bricsBadge.borderColor}`,
                              color: bricsBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.blocs?.isOECD && (
                        <Tooltip title={oecdBadge.tooltip} arrow>
                          <Chip
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                {oecdBadge.icon}
                              </span>
                            }
                            label={oecdBadge.label}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: oecdBadge.backgroundColor,
                              border: `1px solid ${oecdBadge.borderColor}`,
                              color: oecdBadge.textColor,
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.sovereignty && (
                        <Tooltip
                          title={`Autonomous territory administered under the sovereignty of ${country.sovereignty.sovereignName}`}
                          arrow
                        >
                          <Chip
                            component={RouterLink}
                            to={`/country/${country.sovereignty.sovereignCode.toLowerCase()}`}
                            clickable
                            icon={
                              <span
                                style={{
                                  fontSize: "0.95rem",
                                  marginLeft: "4px",
                                }}
                              >
                                👑
                              </span>
                            }
                            label={`Territory of ${country.sovereignty.sovereignName}`}
                            size="small"
                            variant="outlined"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: "rgba(99, 102, 241, 0.18)",
                              borderColor: "primary.main",
                              color: "primary.light",
                              "&:hover": {
                                backgroundColor: "rgba(99, 102, 241, 0.3)",
                              },
                            }}
                          />
                        </Tooltip>
                      )}

                      {country.autonomousRegions &&
                        country.autonomousRegions.length > 0 && (
                          <Tooltip
                            title={`Administers ${country.autonomousRegions.length} autonomous regions and overseas territories`}
                            arrow
                          >
                            <Chip
                              icon={
                                <span
                                  style={{
                                    fontSize: "0.95rem",
                                    marginLeft: "4px",
                                  }}
                                >
                                  🏛️
                                </span>
                              }
                              label={`${country.autonomousRegions.length} Autonomous ${country.autonomousRegions.length === 1 ? "Territory" : "Territories"}`}
                              size="small"
                              variant="outlined"
                              sx={{
                                fontWeight: 700,
                                backgroundColor: "rgba(236, 72, 153, 0.15)",
                                borderColor: "rgba(236, 72, 153, 0.4)",
                                color: "#f472b6",
                              }}
                            />
                          </Tooltip>
                        )}
                    </Stack>
                  </Stack>

                  {country.officialName &&
                    country.officialName !== country.name && (
                      <Typography
                        variant="body1"
                        color="text.secondary"
                        sx={{ fontStyle: "italic" }}
                      >
                        {country.officialName}
                      </Typography>
                    )}

                  <Stack
                    direction="row"
                    flexWrap="wrap"
                    gap={1}
                    sx={{ pt: 0.5 }}
                  >
                    <Chip
                      label={country.region}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                    {country.subregion && (
                      <Chip
                        label={country.subregion}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    )}
                    <Chip
                      label={`ISO: ${country.code}${country.code3 ? ` / ${country.code3}` : ""}`}
                      size="small"
                      variant="outlined"
                    />
                    {country.gdp && (
                      <Tooltip
                        title={`Nominal GDP: ${formatGdpFull(country.gdp.nominal)} (Year: ${country.gdp.year})`}
                        arrow
                      >
                        <Chip
                          label={`GDP: ${formatGdp(country.gdp.nominal)} (${country.gdp.year})`}
                          size="small"
                          color="success"
                          variant="outlined"
                          sx={{
                            fontWeight: 700,
                            backgroundColor: "rgba(16, 185, 129, 0.12)",
                            borderColor: "rgba(16, 185, 129, 0.35)",
                            color: "#6ee7b7",
                          }}
                        />
                      </Tooltip>
                    )}
                  </Stack>
                </Stack>

                {/* Action Links */}
                <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{ pt: 1 }}>
                  <Button
                    component="a"
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    variant="contained"
                    color="success"
                    startIcon={<MapIcon />}
                    size="small"
                    sx={{
                      backgroundColor: "rgba(16, 185, 129, 0.2)",
                      color: "#6ee7b7",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      "&:hover": {
                        backgroundColor: "#10b981",
                        color: "#ffffff",
                      },
                    }}
                  >
                    View on Google Maps ↗
                  </Button>
                  <Button
                    component="a"
                    href={wikipediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    variant="outlined"
                    startIcon={<MenuBookIcon />}
                    size="small"
                    sx={{
                      borderColor: "rgba(255, 255, 255, 0.15)",
                      color: "text.primary",
                      "&:hover": {
                        backgroundColor: "rgba(255, 255, 255, 0.08)",
                      },
                    }}
                  >
                    Wikipedia Article ↗
                  </Button>
                </Stack>
              </CardContent>
            </Grid>
          </Grid>
        </Card>

        {/* Detailed Info Cards Grid */}
        <Grid container spacing={2.5}>
          {/* Geography & Territory */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: "100%", p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{ fontWeight: 700 }}
                >
                  🌍 Geography & Territory
                </Typography>
                <Divider />
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">🏛️ Capital</Typography>
                    <Typography fontWeight={600}>
                      {country.capital || "N/A"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">📍 Region</Typography>
                    <Typography fontWeight={600}>{country.region}</Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">🧭 Subregion</Typography>
                    <Typography fontWeight={600}>
                      {country.subregion || "N/A"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      📐 Total Area
                    </Typography>
                    <Typography fontWeight={600} textAlign="right">
                      {country.area
                        ? `${country.area.toLocaleString()} sq km (${(country.area * 0.386102).toLocaleString(undefined, { maximumFractionDigits: 0 })} sq mi)`
                        : "N/A"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      👥 Population
                    </Typography>
                    <Typography fontWeight={600} textAlign="right">
                      {country.population
                        ? `${country.population.toLocaleString()}${country.gdp?.populationYear ? ` (${country.gdp.populationYear})` : ""}`
                        : "N/A"}
                    </Typography>
                  </Stack>

                  {Boolean(
                    country.population && country.area && country.area > 0,
                  ) && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        📊 Population Density
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {Math.round(
                          country.population / (country.area || 1),
                        ).toLocaleString()}{" "}
                        / sq km (
                        {Math.round(
                          country.population / ((country.area || 1) * 0.386102),
                        ).toLocaleString()}{" "}
                        / sq mi)
                      </Typography>
                    </Stack>
                  )}

                  {country.landlocked !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌊 Maritime Access
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {country.landlocked
                          ? "Landlocked (No Ocean Access)"
                          : "Coastal State"}
                      </Typography>
                    </Stack>
                  )}

                  {country.coastline !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🏖️ Coastline
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatCoastline(country.coastline)}
                      </Typography>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Identity & Codes */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: "100%", p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{ fontWeight: 700 }}
                >
                  🔤 Identity & Codes
                </Typography>
                <Divider />
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🔤 ISO Alpha-2
                    </Typography>
                    <Typography fontWeight={600}>{country.code}</Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🔤 ISO Alpha-3
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.code3 || "N/A"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      📞 Calling Code
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.phoneCode || "N/A"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🏛️ G7 Membership
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isG7 ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🌐 G20 Membership
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isG20
                        ? "Yes (Member State)"
                        : country.blocs?.isG20Guest
                          ? "Permanent Guest Invitee"
                          : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🤝 GCC Membership
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isGCC ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🇪🇺 European Union (EU)
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isEU ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🛂 Schengen Area
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isSchengen ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      💶 Eurozone (€)
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isEurozone ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🛡️ NATO Alliance
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isNATO ? "Yes (Allied Member)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🪙 BRICS+ Bloc
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isBRICS ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      🌐 OECD Organization
                    </Typography>
                    <Typography fontWeight={600}>
                      {country.blocs?.isOECD ? "Yes (Member State)" : "No"}
                    </Typography>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Demographics, Society & Labor */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: "100%", p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{ fontWeight: 700 }}
                >
                  👥 Demographics, Society & Labor
                </Typography>
                <Divider />
                <Stack spacing={1.5}>
                  {country.gdp?.urbanPopulation !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🏙️ Urbanization Rate
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Box
                          sx={{
                            width: 60,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: "rgba(255, 255, 255, 0.1)",
                            overflow: "hidden",
                            display: { xs: "none", sm: "block" },
                          }}
                        >
                          <Box
                            sx={{
                              width: `${Math.min(100, Math.max(0, country.gdp.urbanPopulation))}%`,
                              height: "100%",
                              backgroundColor: "#38bdf8",
                            }}
                          />
                        </Box>
                        <Typography fontWeight={600} textAlign="right">
                          {formatUrbanPopulation(country.gdp.urbanPopulation)}
                          {country.gdp.urbanPopulationYear
                            ? ` (${country.gdp.urbanPopulationYear})`
                            : ""}
                        </Typography>
                      </Stack>
                    </Stack>
                  )}

                  {country.gdp?.lifeExpectancy !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🩺 Life Expectancy
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatLifeExpectancy(country.gdp.lifeExpectancy)}
                        {country.gdp.lifeExpectancyYear
                          ? ` (${country.gdp.lifeExpectancyYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.fertilityRate !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        👶 Fertility Rate
                      </Typography>
                      <Tooltip
                        title="Average births per woman (replacement rate is ~2.1)"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatFertilityRate(country.gdp.fertilityRate)}{" "}
                          births / woman
                          {country.gdp.fertilityRateYear
                            ? ` (${country.gdp.fertilityRateYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.unemployment !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        💼 Unemployment Rate
                      </Typography>
                      <Tooltip
                        title="Modeled ILO estimate (% of total labor force)"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatUnemployment(country.gdp.unemployment)}
                          {country.gdp.unemploymentYear
                            ? ` (${country.gdp.unemploymentYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.literacyRate !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        📚 Adult Literacy Rate
                      </Typography>
                      <Tooltip
                        title="Adult literacy rate (% of people ages 15 and above) from World Bank / UNESCO"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatLiteracyRate(country.gdp.literacyRate)}
                          {country.gdp.literacyRateYear
                            ? ` (${country.gdp.literacyRateYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.gini !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        ⚖️ Income Inequality (Gini)
                      </Typography>
                      <Tooltip
                        title="Gini index measures wealth/income distribution (0 = perfect equality, 100 = perfect inequality)"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatGini(country.gdp.gini)}
                          {country.gdp.giniYear
                            ? ` (${country.gdp.giniYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.internetUsers !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌐 Internet Adoption
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatInternetUsage(country.gdp.internetUsers)}
                        {country.gdp.internetUsersYear
                          ? ` (${country.gdp.internetUsersYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.mobileSubscriptions !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        📱 Mobile Subscriptions
                      </Typography>
                      <Tooltip
                        title="Mobile cellular subscriptions per 100 people"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatMobileSubscriptions(
                            country.gdp.mobileSubscriptions,
                          )}{" "}
                          / 100
                          {country.gdp.mobileSubscriptionsYear
                            ? ` (${country.gdp.mobileSubscriptionsYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  <Box
                    sx={{
                      pt: 0.5,
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Typography
                      component="a"
                      href={`https://data.worldbank.org/country/${country.code}`}
                      target="_blank"
                      rel="noreferrer"
                      variant="caption"
                      sx={{
                        color: "primary.light",
                        textDecoration: "none",
                        "&:hover": { textDecoration: "underline" },
                      }}
                    >
                      Source: World Bank (WDI) ↗
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Environmental, Energy & Climate */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: "100%", p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{ fontWeight: 700 }}
                >
                  ⚡ Environment, Energy & Climate
                </Typography>
                <Divider />
                <Stack spacing={1.5}>
                  {country.airQuality && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🍃 Ambient Air Quality
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography fontWeight={600} textAlign="right">
                          {formatPm25(country.airQuality.pm25)}
                        </Typography>
                        <Chip
                          label={`${country.airQuality.category} (AQI ${country.airQuality.aqi})`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            backgroundColor: getAqiBadgeConfig(
                              country.airQuality.category,
                            ).bg,
                            color: getAqiBadgeConfig(
                              country.airQuality.category,
                            ).color,
                            border: `1px solid ${getAqiBadgeConfig(country.airQuality.category).border}`,
                          }}
                        />
                      </Stack>
                    </Stack>
                  )}

                  {country.gdp?.renewableEnergy !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌱 Renewable Energy Share
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Box
                          sx={{
                            width: 60,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: "rgba(255, 255, 255, 0.1)",
                            overflow: "hidden",
                            display: { xs: "none", sm: "block" },
                          }}
                        >
                          <Box
                            sx={{
                              width: `${Math.min(100, Math.max(0, country.gdp.renewableEnergy))}%`,
                              height: "100%",
                              backgroundColor: "#10b981",
                            }}
                          />
                        </Box>
                        <Typography fontWeight={600} textAlign="right">
                          {formatRenewableEnergy(country.gdp.renewableEnergy)}
                          {country.gdp.renewableEnergyYear
                            ? ` (${country.gdp.renewableEnergyYear})`
                            : ""}
                        </Typography>
                      </Stack>
                    </Stack>
                  )}

                  {country.gdp?.co2PerCapita !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🏭 CO₂ per Capita
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatCo2PerCapita(country.gdp.co2PerCapita)}
                        {country.gdp.co2Emissions !== undefined
                          ? ` (${formatCo2Emissions(country.gdp.co2Emissions)} total)`
                          : country.gdp.co2PerCapitaYear
                            ? ` (${country.gdp.co2PerCapitaYear})`
                            : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.forestCover !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌲 Forest Cover
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Box
                          sx={{
                            width: 60,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: "rgba(255, 255, 255, 0.1)",
                            overflow: "hidden",
                            display: { xs: "none", sm: "block" },
                          }}
                        >
                          <Box
                            sx={{
                              width: `${Math.min(100, Math.max(0, country.gdp.forestCover))}%`,
                              height: "100%",
                              backgroundColor: "#059669",
                            }}
                          />
                        </Box>
                        <Typography fontWeight={600} textAlign="right">
                          {formatForestCover(country.gdp.forestCover)}
                          {country.gdp.forestCoverYear
                            ? ` (${country.gdp.forestCoverYear})`
                            : ""}
                        </Typography>
                      </Stack>
                    </Stack>
                  )}

                  {country.gdp?.electricPowerConsumption !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🔌 Electric Power Consumption
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatElectricPowerConsumption(
                          country.gdp.electricPowerConsumption,
                        )}{" "}
                        / person
                        {country.gdp.electricPowerConsumptionYear
                          ? ` (${country.gdp.electricPowerConsumptionYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.electricityAccess !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        💡 Electricity Access
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Box
                          sx={{
                            width: 60,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: "rgba(255, 255, 255, 0.1)",
                            overflow: "hidden",
                            display: { xs: "none", sm: "block" },
                          }}
                        >
                          <Box
                            sx={{
                              width: `${Math.min(100, Math.max(0, country.gdp.electricityAccess))}%`,
                              height: "100%",
                              backgroundColor: "#f59e0b",
                            }}
                          />
                        </Box>
                        <Typography fontWeight={600} textAlign="right">
                          {formatElectricityAccess(
                            country.gdp.electricityAccess,
                          )}
                          {country.gdp.electricityAccessYear
                            ? ` (${country.gdp.electricityAccessYear})`
                            : ""}
                        </Typography>
                      </Stack>
                    </Stack>
                  )}

                  <Box
                    sx={{
                      pt: 0.5,
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Typography
                      component="a"
                      href={`https://data.worldbank.org/topic/climate-change?locations=${country.code}`}
                      target="_blank"
                      rel="noreferrer"
                      variant="caption"
                      sx={{
                        color: "primary.light",
                        textDecoration: "none",
                        "&:hover": { textDecoration: "underline" },
                      }}
                    >
                      Source: World Bank / Climate Watch ↗
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Left Column: NPT and Currencies & Languages */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2.5} sx={{ height: "100%" }}>
              {/* Nuclear Non-Proliferation Treaty (NPT) */}
              <Card variant="outlined" sx={{ p: 1 }}>
                <CardContent
                  sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap={1}
                  >
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700 }}
                    >
                      ⚛️ Non-Proliferation Treaty (NPT)
                    </Typography>
                    {country.npt && (
                      <Chip
                        size="small"
                        label={nptBadge.shortLabel}
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.75rem",
                          backgroundColor: nptBadge.backgroundColor,
                          border: `1px solid ${nptBadge.borderColor}`,
                          color: nptBadge.textColor,
                        }}
                      />
                    )}
                  </Stack>
                  <Divider />
                  <Stack spacing={1.5}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">📋 Status</Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {country.npt?.statusLabel || "Unknown"}
                      </Typography>
                    </Stack>

                    {country.npt?.signedDate && (
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography color="text.secondary">
                          ✍️ Signed
                        </Typography>
                        <Typography fontWeight={600} textAlign="right">
                          {country.npt.signedDate}
                        </Typography>
                      </Stack>
                    )}

                    {country.npt?.depositedDate && (
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography color="text.secondary">
                          📥 Ratified / Deposited
                        </Typography>
                        <Typography fontWeight={600} textAlign="right">
                          {country.npt.depositedDate}
                        </Typography>
                      </Stack>
                    )}

                    {country.npt?.method && (
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography color="text.secondary">
                          📜 Method
                        </Typography>
                        <Typography fontWeight={600} textAlign="right">
                          {country.npt.method}
                        </Typography>
                      </Stack>
                    )}

                    {country.npt?.sovereignState && (
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography color="text.secondary">
                          👑 Administering State
                        </Typography>
                        <Typography fontWeight={600}>
                          {country.npt.sovereignState}
                        </Typography>
                      </Stack>
                    )}

                    {country.npt?.notes && (
                      <Box
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", lineHeight: 1.5 }}
                        >
                          💡 {country.npt.notes}
                        </Typography>
                      </Box>
                    )}

                    <Box
                      sx={{
                        pt: 0.5,
                        display: "flex",
                        justifyContent: "flex-end",
                      }}
                    >
                      <Typography
                        component="a"
                        href="https://treaties.unoda.org/t/npt"
                        target="_blank"
                        rel="noreferrer"
                        variant="caption"
                        sx={{
                          color: "primary.light",
                          textDecoration: "none",
                          "&:hover": { textDecoration: "underline" },
                        }}
                      >
                        Source: UNODA Treaty Database ↗
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>

              {/* Currencies & Spoken Languages */}
              <Card variant="outlined" sx={{ p: 1, flexGrow: 1 }}>
                <CardContent
                  sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                >
                  {/* Currencies */}
                  <Box>
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700, mb: 1.5 }}
                    >
                      💵 Currencies
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {country.currencies && country.currencies.length > 0 ? (
                        country.currencies.map((curr) => (
                          <Chip
                            key={curr}
                            label={curr}
                            color="success"
                            variant="outlined"
                            sx={{
                              fontWeight: 600,
                              backgroundColor: "rgba(16, 185, 129, 0.12)",
                              borderColor: "rgba(16, 185, 129, 0.3)",
                              color: "#6ee7b7",
                            }}
                          />
                        ))
                      ) : (
                        <Typography color="text.secondary">N/A</Typography>
                      )}
                    </Stack>
                  </Box>

                  <Divider />

                  {/* Spoken Languages */}
                  <Box>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{ mb: 1.5 }}
                    >
                      <Typography
                        variant="h6"
                        component="h2"
                        sx={{ fontWeight: 700 }}
                      >
                        🗣️ Spoken Languages
                      </Typography>
                      <Chip
                        label={country.languages ? country.languages.length : 0}
                        size="small"
                        color={
                          country.languages && country.languages.length > 0
                            ? "secondary"
                            : "default"
                        }
                        variant="outlined"
                        sx={{
                          fontWeight: 700,
                          height: 22,
                          fontSize: "0.75rem",
                        }}
                      />
                    </Stack>
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {country.languages && country.languages.length > 0 ? (
                        country.languages.map((lang) => (
                          <Chip
                            key={lang}
                            label={lang}
                            size="small"
                            sx={{
                              backgroundColor: "rgba(168, 85, 247, 0.15)",
                              color: "#e9d5ff",
                              border: "1px solid rgba(168, 85, 247, 0.3)",
                              fontWeight: 600,
                              fontSize: "0.8rem",
                            }}
                          />
                        ))
                      ) : (
                        <Typography color="text.secondary">N/A</Typography>
                      )}
                    </Stack>
                  </Box>
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          {/* Economy & GDP */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: "100%", p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Typography
                    variant="h6"
                    component="h2"
                    sx={{ fontWeight: 700 }}
                  >
                    📊 Economy & GDP
                  </Typography>
                  {country.gdp?.year && (
                    <Chip
                      size="small"
                      label={`Reporting Year: ${country.gdp.year}`}
                      variant="outlined"
                      sx={{
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        backgroundColor: "rgba(14, 165, 233, 0.12)",
                        borderColor: "rgba(14, 165, 233, 0.35)",
                        color: "#38bdf8",
                      }}
                    />
                  )}
                </Stack>
                <Divider />
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography color="text.secondary">
                      💰 Nominal GDP
                    </Typography>
                    <Typography fontWeight={700} textAlign="right">
                      {country.gdp ? formatGdpFull(country.gdp.nominal) : "N/A"}
                    </Typography>
                  </Stack>

                  {country.gdp?.perCapita && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        👤 GDP per Capita
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatGdpPerCapita(country.gdp.perCapita)} / person
                      </Typography>
                    </Stack>
                  )}

                  {gdpRank && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌐 Global GDP Rank
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        #{gdpRank.rank} of {gdpRank.total} (Top{" "}
                        {Math.max(1, 100 - gdpRank.percentile)}%)
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.ppp && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🛒 GDP (PPP)
                      </Typography>
                      <Typography fontWeight={700} textAlign="right">
                        {formatPppFull(country.gdp.ppp)}
                        {country.gdp.pppYear &&
                        country.gdp.pppYear !== country.gdp.year
                          ? ` (${country.gdp.pppYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.pppPerCapita && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        👥 GDP per Capita (PPP)
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatPppPerCapita(country.gdp.pppPerCapita)} / person
                      </Typography>
                    </Stack>
                  )}

                  {pppRank && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌐 Global PPP Rank
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        #{pppRank.rank} of {pppRank.total} (Top{" "}
                        {Math.max(1, 100 - pppRank.percentile)}%)
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.growth !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        📈 Real GDP Growth
                      </Typography>
                      <Typography
                        fontWeight={700}
                        textAlign="right"
                        sx={{
                          color:
                            country.gdp.growth > 0
                              ? "success.light"
                              : country.gdp.growth < 0
                                ? "error.light"
                                : "text.primary",
                        }}
                      >
                        {formatGdpGrowth(country.gdp.growth)}
                        {country.gdp.growthYear
                          ? ` (${country.gdp.growthYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.inflation !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🏷️ Inflation Rate (CPI)
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {formatInflation(country.gdp.inflation)}
                        {country.gdp.inflationYear
                          ? ` (${country.gdp.inflationYear})`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {(country.gdp?.trade?.exports !== undefined ||
                    country.gdp?.trade?.imports !== undefined) && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🚢 Trade (% of GDP)
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {country.gdp.trade?.exports !== undefined
                          ? `Exports: ${formatPercent(country.gdp.trade.exports)}`
                          : ""}
                        {country.gdp.trade?.exports !== undefined &&
                        country.gdp.trade?.imports !== undefined
                          ? " • "
                          : ""}
                        {country.gdp.trade?.imports !== undefined
                          ? `Imports: ${formatPercent(country.gdp.trade.imports)}`
                          : ""}
                      </Typography>
                    </Stack>
                  )}

                  {country.gdp?.governmentDebt !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🏛️ Public Debt (% of GDP)
                      </Typography>
                      <Tooltip
                        title="Central government debt, total (% of GDP) from World Bank"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatGovernmentDebt(country.gdp.governmentDebt)}
                          {country.gdp.governmentDebtYear
                            ? ` (${country.gdp.governmentDebtYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.fdiInflows !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        🌐 FDI Net Inflows
                      </Typography>
                      <Tooltip
                        title="Foreign direct investment, net inflows (% of GDP) from World Bank"
                        arrow
                      >
                        <Typography
                          fontWeight={600}
                          textAlign="right"
                          sx={{
                            color:
                              country.gdp.fdiInflows > 0
                                ? "success.light"
                                : country.gdp.fdiInflows < 0
                                  ? "error.light"
                                  : "text.primary",
                          }}
                        >
                          {formatFdiInflows(country.gdp.fdiInflows)}
                          {country.gdp.fdiInflowsYear
                            ? ` (${country.gdp.fdiInflowsYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.taxRevenue !== undefined && (
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        💰 Tax Revenue (% of GDP)
                      </Typography>
                      <Tooltip
                        title="Compulsory transfers to the central government for public purposes (% of GDP) from World Bank"
                        arrow
                      >
                        <Typography fontWeight={600} textAlign="right">
                          {formatTaxRevenue(country.gdp.taxRevenue)}
                          {country.gdp.taxRevenueYear
                            ? ` (${country.gdp.taxRevenueYear})`
                            : ""}
                        </Typography>
                      </Tooltip>
                    </Stack>
                  )}

                  {country.gdp?.sectors && (
                    <Box sx={{ pt: 1 }}>
                      <SectorPieChart sectors={country.gdp.sectors} />
                    </Box>
                  )}

                  {country.economicSystem && (
                    <Box sx={{ pt: 1 }}>
                      <EconomicSystemBars
                        economicSystem={country.economicSystem}
                      />
                    </Box>
                  )}

                  <Box
                    sx={{
                      pt: 0.5,
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Typography
                      component="a"
                      href={`https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=${country.code}`}
                      target="_blank"
                      rel="noreferrer"
                      variant="caption"
                      sx={{
                        color: "primary.light",
                        textDecoration: "none",
                        "&:hover": { textDecoration: "underline" },
                      }}
                    >
                      Source: {country.gdp?.source || "World Bank (WDI)"} ↗
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Tax System & Global Income Regime */}
          <Grid size={{ xs: 12 }}>
            <Card
              variant="outlined"
              sx={{
                p: { xs: 1.5, sm: 2 },
                borderRadius: 3.5,
                background:
                  "linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.85) 100%)",
                borderColor:
                  country.tax?.systemType === "zero_tax"
                    ? "rgba(16, 185, 129, 0.45)"
                    : country.tax?.systemType === "territorial"
                      ? "rgba(14, 165, 233, 0.45)"
                      : country.tax?.systemType === "non_dom"
                        ? "rgba(168, 85, 247, 0.45)"
                        : "rgba(255, 255, 255, 0.12)",
                boxShadow:
                  country.tax?.systemType === "zero_tax"
                    ? "0 8px 32px rgba(16, 185, 129, 0.12)"
                    : country.tax?.systemType === "territorial"
                      ? "0 8px 32px rgba(14, 165, 233, 0.12)"
                      : "0 8px 32px rgba(0, 0, 0, 0.25)",
              }}
            >
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
              >
                {/* Header */}
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1.5}
                >
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                      }}
                    >
                      <span>💰</span> Tax System & Global Income
                    </Typography>
                    {country.tax?.isZeroGlobalTax && (
                      <Chip
                        icon={
                          <span style={{ fontSize: "0.85rem", marginLeft: 4 }}>
                            ✨
                          </span>
                        }
                        label="Zero Global Income Tax"
                        size="small"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.75rem",
                          backgroundColor: "rgba(16, 185, 129, 0.2)",
                          color: "#6ee7b7",
                          border: "1px solid rgba(16, 185, 129, 0.45)",
                        }}
                      />
                    )}
                  </Stack>

                  <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.75}>
                    <Chip
                      icon={
                        <span style={{ fontSize: "0.85rem", marginLeft: 4 }}>
                          {taxBadge.icon}
                        </span>
                      }
                      label={country.tax?.systemLabel || taxBadge.label}
                      sx={{
                        fontWeight: 700,
                        fontSize: "0.8rem",
                        backgroundColor: taxBadge.backgroundColor,
                        border: `1px solid ${taxBadge.borderColor}`,
                        color: taxBadge.textColor,
                      }}
                    />
                    {country.tax?.headlineRate && (
                      <Chip
                        label={`Headline: ${country.tax.headlineRate}`}
                        size="small"
                        variant="outlined"
                        sx={{
                          fontWeight: 700,
                          borderColor: "rgba(255, 255, 255, 0.2)",
                          color: "text.primary",
                        }}
                      />
                    )}
                    {country.gdp?.taxRevenue !== undefined && (
                      <Chip
                        label={`Tax/GDP: ${formatTaxRevenue(country.gdp.taxRevenue)}${country.gdp.taxRevenueYear ? ` (${country.gdp.taxRevenueYear})` : ""}`}
                        size="small"
                        variant="outlined"
                        sx={{
                          fontWeight: 700,
                          borderColor: "rgba(56, 189, 248, 0.35)",
                          backgroundColor: "rgba(56, 189, 248, 0.08)",
                          color: "#38bdf8",
                        }}
                      />
                    )}
                  </Stack>
                </Stack>

                <Divider />

                {/* Summary Banner */}
                {country.tax?.summary && (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      backgroundColor: "rgba(15, 23, 42, 0.6)",
                      borderColor: "rgba(255, 255, 255, 0.08)",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary",
                        lineHeight: 1.6,
                        fontSize: "0.9rem",
                      }}
                    >
                      {country.tax.summary}
                    </Typography>
                  </Paper>
                )}

                {/* Rate Statistics Grid */}
                <Grid container spacing={2}>
                  {/* Foreign Income Tax Rate */}
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        height: "100%",
                        backgroundColor: "rgba(15, 23, 42, 0.5)",
                        borderColor: country.tax?.isZeroGlobalTax
                          ? "rgba(16, 185, 129, 0.35)"
                          : "rgba(255, 255, 255, 0.08)",
                      }}
                    >
                      <Stack spacing={0.75}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontWeight: 700,
                            letterSpacing: "0.03em",
                            textTransform: "uppercase",
                          }}
                        >
                          🌍 Foreign Income Tax
                        </Typography>
                        <Typography
                          variant="body1"
                          sx={{
                            fontWeight: 800,
                            color: country.tax?.isZeroGlobalTax
                              ? "#6ee7b7"
                              : "text.primary",
                          }}
                        >
                          {country.tax?.foreignIncomeTaxRate ||
                            "Standard Worldwide"}
                        </Typography>
                      </Stack>
                    </Paper>
                  </Grid>

                  {/* Domestic Personal Income Tax Rate */}
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        height: "100%",
                        backgroundColor: "rgba(15, 23, 42, 0.5)",
                        borderColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    >
                      <Stack spacing={0.75}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontWeight: 700,
                            letterSpacing: "0.03em",
                            textTransform: "uppercase",
                          }}
                        >
                          💼 Local Income Tax
                        </Typography>
                        <Typography
                          variant="body1"
                          sx={{
                            fontWeight: 800,
                            color:
                              country.tax?.personalIncomeTaxRate === "0%"
                                ? "#6ee7b7"
                                : "text.primary",
                          }}
                        >
                          {country.tax?.personalIncomeTaxRate ||
                            "Standard Rates"}
                        </Typography>
                      </Stack>
                    </Paper>
                  </Grid>

                  {/* Capital Gains Tax Rate */}
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        height: "100%",
                        backgroundColor: "rgba(15, 23, 42, 0.5)",
                        borderColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    >
                      <Stack spacing={0.75}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontWeight: 700,
                            letterSpacing: "0.03em",
                            textTransform: "uppercase",
                          }}
                        >
                          📈 Capital Gains Tax
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 800 }}>
                          {country.tax?.capitalGainsTaxRate ||
                            "Varies by asset"}
                        </Typography>
                      </Stack>
                    </Paper>
                  </Grid>

                  {/* Corporate Tax Rate */}
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        height: "100%",
                        backgroundColor: "rgba(15, 23, 42, 0.5)",
                        borderColor: "rgba(255, 255, 255, 0.08)",
                      }}
                    >
                      <Stack spacing={0.75}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontWeight: 700,
                            letterSpacing: "0.03em",
                            textTransform: "uppercase",
                          }}
                        >
                          🏢 Corporate Tax Rate
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 800 }}>
                          {country.tax?.corporateTaxRate ||
                            "Standard Corporate Rates"}
                        </Typography>
                      </Stack>
                    </Paper>
                  </Grid>
                </Grid>

                {/* Residency Rules and Caveats */}
                <Stack spacing={1.5} sx={{ pt: 0.5 }}>
                  {country.tax?.residencyRule && (
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      justifyContent="space-between"
                      gap={1}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        backgroundColor: "rgba(30, 41, 59, 0.4)",
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          color: "text.secondary",
                          minWidth: 160,
                        }}
                      >
                        📅 Tax Residency:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 600, color: "text.primary" }}
                      >
                        {country.tax.residencyRule}
                      </Typography>
                    </Stack>
                  )}

                  {country.tax?.notes && (
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      justifyContent="space-between"
                      gap={1}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        backgroundColor: "rgba(30, 41, 59, 0.4)",
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          color: "warning.light",
                          minWidth: 160,
                        }}
                      >
                        ℹ️ Key Notes & Caveats:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "text.secondary", fontWeight: 500 }}
                      >
                        {country.tax.notes}
                      </Typography>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Sovereign Credit Ratings Card */}
          <Grid size={{ xs: 12 }}>
            <Card
              variant="outlined"
              sx={{
                p: { xs: 1.5, sm: 2 },
                borderRadius: 3.5,
                backgroundColor: "rgba(15, 23, 42, 0.65)",
                borderColor:
                  creditGradeBadge.border || "rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.25)",
              }}
            >
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
              >
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  alignItems={{ xs: "flex-start", md: "center" }}
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1.5}
                >
                  <Stack spacing={0.5}>
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Typography
                        variant="h5"
                        component="h2"
                        sx={{ fontWeight: 800 }}
                      >
                        🏛️ Sovereign Credit Ratings
                      </Typography>
                      <Chip
                        icon={
                          <span style={{ fontSize: "0.85rem", marginLeft: 4 }}>
                            {creditGradeBadge.icon}
                          </span>
                        }
                        label={creditGradeBadge.label}
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          backgroundColor: creditGradeBadge.bg,
                          border: `1px solid ${creditGradeBadge.border}`,
                          color: creditGradeBadge.color,
                        }}
                      />
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      Long-term foreign-currency sovereign debt ratings
                      evaluating sovereign default risk, fiscal capacity, and
                      institutional stability
                    </Typography>
                  </Stack>

                  {country.creditRatings?.averageScore && (
                    <Chip
                      label={`Composite Benchmark: ${country.creditRatings.averageScore} / 21`}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        backgroundColor: "rgba(99, 102, 241, 0.15)",
                        border: "1px solid rgba(99, 102, 241, 0.35)",
                        color: "primary.light",
                      }}
                    />
                  )}
                </Stack>

                <Divider />

                {/* Agencies Grid */}
                <Grid container spacing={2}>
                  {/* S&P Global */}
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        backgroundColor: "rgba(30, 41, 59, 0.45)",
                        borderColor: country.creditRatings?.sp
                          ? "rgba(255, 255, 255, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: 1.5,
                      }}
                    >
                      <Stack spacing={1}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 800, color: "text.primary" }}
                          >
                            Standard &amp; Poor&apos;s (S&amp;P)
                          </Typography>
                          {country.creditRatings?.sp ? (
                            <Chip
                              label={
                                country.creditRatings.sp.grade === "investment"
                                  ? "Investment"
                                  : "Speculative"
                              }
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                backgroundColor:
                                  country.creditRatings.sp.grade ===
                                  "investment"
                                    ? "rgba(16, 185, 129, 0.15)"
                                    : "rgba(245, 158, 11, 0.15)",
                                color:
                                  country.creditRatings.sp.grade ===
                                  "investment"
                                    ? "#34d399"
                                    : "#fbbf24",
                              }}
                            />
                          ) : (
                            <Chip
                              label="Unrated"
                              size="small"
                              sx={{ height: 20, fontSize: "0.68rem" }}
                            />
                          )}
                        </Stack>

                        {country.creditRatings?.sp ? (
                          <>
                            <Stack
                              direction="row"
                              alignItems="baseline"
                              spacing={1.5}
                            >
                              <Typography
                                variant="h4"
                                sx={{
                                  fontWeight: 900,
                                  letterSpacing: "-0.02em",
                                  color:
                                    country.creditRatings.sp.grade ===
                                    "investment"
                                      ? "#34d399"
                                      : country.creditRatings.sp.grade ===
                                          "default"
                                        ? "#f87171"
                                        : "#fbbf24",
                                }}
                              >
                                {country.creditRatings.sp.rating}
                              </Typography>
                              {(() => {
                                const ob = getOutlookBadgeConfig(
                                  country.creditRatings.sp.outlook,
                                );
                                return (
                                  <Chip
                                    size="small"
                                    icon={
                                      <span
                                        style={{
                                          fontSize: "0.75rem",
                                          marginLeft: 4,
                                        }}
                                      >
                                        {ob.icon}
                                      </span>
                                    }
                                    label={ob.label}
                                    sx={{
                                      height: 22,
                                      fontSize: "0.72rem",
                                      fontWeight: 700,
                                      backgroundColor: ob.bg,
                                      color: ob.color,
                                      border: `1px solid ${ob.border}`,
                                    }}
                                  />
                                );
                              })()}
                            </Stack>
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary", lineHeight: 1.4 }}
                            >
                              {getRatingTierDescription(
                                country.creditRatings.sp.rating,
                                "sp",
                              )}
                            </Typography>
                          </>
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{ color: "text.secondary", py: 1 }}
                          >
                            Not rated by S&amp;P Global Ratings
                          </Typography>
                        )}
                      </Stack>

                      {country.creditRatings?.sp?.date && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                            pt: 1,
                            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
                          }}
                        >
                          Action Date: {country.creditRatings.sp.date}
                        </Typography>
                      )}
                    </Paper>
                  </Grid>

                  {/* Moody's */}
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        backgroundColor: "rgba(30, 41, 59, 0.45)",
                        borderColor: country.creditRatings?.moodys
                          ? "rgba(255, 255, 255, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: 1.5,
                      }}
                    >
                      <Stack spacing={1}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 800, color: "text.primary" }}
                          >
                            Moody&apos;s Ratings
                          </Typography>
                          {country.creditRatings?.moodys ? (
                            <Chip
                              label={
                                country.creditRatings.moodys.grade ===
                                "investment"
                                  ? "Investment"
                                  : "Speculative"
                              }
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                backgroundColor:
                                  country.creditRatings.moodys.grade ===
                                  "investment"
                                    ? "rgba(16, 185, 129, 0.15)"
                                    : "rgba(245, 158, 11, 0.15)",
                                color:
                                  country.creditRatings.moodys.grade ===
                                  "investment"
                                    ? "#34d399"
                                    : "#fbbf24",
                              }}
                            />
                          ) : (
                            <Chip
                              label="Unrated"
                              size="small"
                              sx={{ height: 20, fontSize: "0.68rem" }}
                            />
                          )}
                        </Stack>

                        {country.creditRatings?.moodys ? (
                          <>
                            <Stack
                              direction="row"
                              alignItems="baseline"
                              spacing={1.5}
                            >
                              <Typography
                                variant="h4"
                                sx={{
                                  fontWeight: 900,
                                  letterSpacing: "-0.02em",
                                  color:
                                    country.creditRatings.moodys.grade ===
                                    "investment"
                                      ? "#34d399"
                                      : country.creditRatings.moodys.grade ===
                                          "default"
                                        ? "#f87171"
                                        : "#fbbf24",
                                }}
                              >
                                {country.creditRatings.moodys.rating}
                              </Typography>
                              {(() => {
                                const ob = getOutlookBadgeConfig(
                                  country.creditRatings.moodys.outlook,
                                );
                                return (
                                  <Chip
                                    size="small"
                                    icon={
                                      <span
                                        style={{
                                          fontSize: "0.75rem",
                                          marginLeft: 4,
                                        }}
                                      >
                                        {ob.icon}
                                      </span>
                                    }
                                    label={ob.label}
                                    sx={{
                                      height: 22,
                                      fontSize: "0.72rem",
                                      fontWeight: 700,
                                      backgroundColor: ob.bg,
                                      color: ob.color,
                                      border: `1px solid ${ob.border}`,
                                    }}
                                  />
                                );
                              })()}
                            </Stack>
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary", lineHeight: 1.4 }}
                            >
                              {getRatingTierDescription(
                                country.creditRatings.moodys.rating,
                                "moodys",
                              )}
                            </Typography>
                          </>
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{ color: "text.secondary", py: 1 }}
                          >
                            Not rated by Moody&apos;s Ratings
                          </Typography>
                        )}
                      </Stack>

                      {country.creditRatings?.moodys?.date && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                            pt: 1,
                            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
                          }}
                        >
                          Action Date: {country.creditRatings.moodys.date}
                        </Typography>
                      )}
                    </Paper>
                  </Grid>

                  {/* Fitch Ratings */}
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        backgroundColor: "rgba(30, 41, 59, 0.45)",
                        borderColor: country.creditRatings?.fitch
                          ? "rgba(255, 255, 255, 0.12)"
                          : "rgba(255, 255, 255, 0.05)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: 1.5,
                      }}
                    >
                      <Stack spacing={1}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 800, color: "text.primary" }}
                          >
                            Fitch Ratings
                          </Typography>
                          {country.creditRatings?.fitch ? (
                            <Chip
                              label={
                                country.creditRatings.fitch.grade ===
                                "investment"
                                  ? "Investment"
                                  : "Speculative"
                              }
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                backgroundColor:
                                  country.creditRatings.fitch.grade ===
                                  "investment"
                                    ? "rgba(16, 185, 129, 0.15)"
                                    : "rgba(245, 158, 11, 0.15)",
                                color:
                                  country.creditRatings.fitch.grade ===
                                  "investment"
                                    ? "#34d399"
                                    : "#fbbf24",
                              }}
                            />
                          ) : (
                            <Chip
                              label="Unrated"
                              size="small"
                              sx={{ height: 20, fontSize: "0.68rem" }}
                            />
                          )}
                        </Stack>

                        {country.creditRatings?.fitch ? (
                          <>
                            <Stack
                              direction="row"
                              alignItems="baseline"
                              spacing={1.5}
                            >
                              <Typography
                                variant="h4"
                                sx={{
                                  fontWeight: 900,
                                  letterSpacing: "-0.02em",
                                  color:
                                    country.creditRatings.fitch.grade ===
                                    "investment"
                                      ? "#34d399"
                                      : country.creditRatings.fitch.grade ===
                                          "default"
                                        ? "#f87171"
                                        : "#fbbf24",
                                }}
                              >
                                {country.creditRatings.fitch.rating}
                              </Typography>
                              {(() => {
                                const ob = getOutlookBadgeConfig(
                                  country.creditRatings.fitch.outlook,
                                );
                                return (
                                  <Chip
                                    size="small"
                                    icon={
                                      <span
                                        style={{
                                          fontSize: "0.75rem",
                                          marginLeft: 4,
                                        }}
                                      >
                                        {ob.icon}
                                      </span>
                                    }
                                    label={ob.label}
                                    sx={{
                                      height: 22,
                                      fontSize: "0.72rem",
                                      fontWeight: 700,
                                      backgroundColor: ob.bg,
                                      color: ob.color,
                                      border: `1px solid ${ob.border}`,
                                    }}
                                  />
                                );
                              })()}
                            </Stack>
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary", lineHeight: 1.4 }}
                            >
                              {getRatingTierDescription(
                                country.creditRatings.fitch.rating,
                                "fitch",
                              )}
                            </Typography>
                          </>
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{ color: "text.secondary", py: 1 }}
                          >
                            Not rated by Fitch Ratings
                          </Typography>
                        )}
                      </Stack>

                      {country.creditRatings?.fitch?.date && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.7rem",
                            pt: 1,
                            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
                          }}
                        >
                          Action Date: {country.creditRatings.fitch.date}
                        </Typography>
                      )}
                    </Paper>
                  </Grid>
                </Grid>

                <Box
                  sx={{
                    pt: 1,
                    borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    Ratings benchmarked on a 21-tier linear scale from AAA/Aaa
                    (Prime, 21) down to D/C (Default, 1).
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    Sources: Standard &amp; Poor&apos;s, Moody&apos;s, Fitch
                    Ratings
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Sovereign Nation & Autonomy (for territories) */}
          {country.sovereignty && (
            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                variant="outlined"
                sx={{
                  height: "100%",
                  p: 1,
                  borderColor: "rgba(99, 102, 241, 0.35)",
                  backgroundColor: "rgba(15, 23, 42, 0.6)",
                }}
              >
                <CardContent
                  sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap={1}
                  >
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700 }}
                    >
                      🏛️ Sovereign Nation & Autonomy
                    </Typography>
                    <Chip
                      size="small"
                      label={country.sovereignty.typeLabel}
                      color="primary"
                      variant="filled"
                      sx={{ fontWeight: 700, fontSize: "0.72rem" }}
                    />
                  </Stack>
                  <Divider />
                  <Stack spacing={1.5}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        👑 Sovereign Country
                      </Typography>
                      <Button
                        component={RouterLink}
                        to={`/country/${country.sovereignty.sovereignCode.toLowerCase()}`}
                        variant="outlined"
                        size="small"
                        sx={{
                          py: 0.4,
                          px: 1.5,
                          fontWeight: 700,
                          fontSize: "0.85rem",
                          borderColor: "primary.main",
                          color: "primary.light",
                          backgroundColor: "rgba(99, 102, 241, 0.12)",
                          "&:hover": {
                            backgroundColor: "rgba(99, 102, 241, 0.25)",
                            borderColor: "primary.light",
                          },
                        }}
                      >
                        {getCountryEmoji(country.sovereignty.sovereignCode)}{" "}
                        {country.sovereignty.sovereignName} (
                        {country.sovereignty.sovereignCode}) ↗
                      </Button>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography color="text.secondary">
                        📜 Political Classification
                      </Typography>
                      <Typography fontWeight={600} textAlign="right">
                        {country.sovereignty.typeLabel}
                      </Typography>
                    </Stack>

                    {country.sovereignty.notes && (
                      <Box
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          backgroundColor: "rgba(30, 41, 59, 0.5)",
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", lineHeight: 1.5 }}
                        >
                          💡 {country.sovereignty.notes}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Autonomous Regions & Overseas Territories Grid (for sovereign countries) */}
          {country.autonomousRegions &&
            country.autonomousRegions.length > 0 && (
              <Grid size={{ xs: 12 }}>
                <Card
                  variant="outlined"
                  sx={{
                    borderRadius: 3.5,
                    p: 1,
                    backgroundColor: "rgba(15, 23, 42, 0.65)",
                    borderColor: "rgba(99, 102, 241, 0.35)",
                    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.25)",
                  }}
                >
                  <CardContent
                    sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      flexWrap="wrap"
                      gap={1}
                    >
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Typography
                          variant="h6"
                          component="h2"
                          sx={{
                            fontWeight: 800,
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                          }}
                        >
                          <span>🏛️</span> Autonomous Regions & Overseas
                          Territories
                        </Typography>
                        <Chip
                          label={`${country.autonomousRegions.length} ${country.autonomousRegions.length === 1 ? "territory" : "territories"}`}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        Click any region to explore its detailed profile
                      </Typography>
                    </Stack>
                    <Divider />
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          sm: "repeat(2, 1fr)",
                          md: "repeat(3, 1fr)",
                          lg: "repeat(4, 1fr)",
                        },
                        gap: 1.5,
                      }}
                    >
                      {country.autonomousRegions.map((region) => {
                        const flagUrl = `https://flagcdn.com/w80/${region.code.toLowerCase()}.png`;
                        return (
                          <Card
                            key={region.code}
                            variant="outlined"
                            sx={{
                              borderRadius: 2.5,
                              backgroundColor: "rgba(30, 41, 59, 0.6)",
                              borderColor: "rgba(255, 255, 255, 0.1)",
                              transition: "all 0.2s ease",
                              "&:hover": {
                                borderColor: "primary.main",
                                backgroundColor: "rgba(99, 102, 241, 0.12)",
                                transform: "translateY(-2px)",
                                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.3)",
                              },
                            }}
                          >
                            <CardActionArea
                              component={RouterLink}
                              to={`/country/${region.code.toLowerCase()}`}
                              sx={{
                                p: 1.5,
                                height: "100%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                justifyContent: "space-between",
                                gap: 1,
                              }}
                            >
                              <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.25}
                                sx={{ width: "100%" }}
                              >
                                <Box
                                  component="img"
                                  src={flagUrl}
                                  alt=""
                                  sx={{
                                    width: 32,
                                    height: 22,
                                    borderRadius: 0.5,
                                    objectFit: "cover",
                                    border:
                                      "1px solid rgba(255, 255, 255, 0.15)",
                                  }}
                                  onError={(
                                    e: React.SyntheticEvent<HTMLImageElement>,
                                  ) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                  <Typography
                                    variant="body2"
                                    sx={{
                                      fontWeight: 700,
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {region.name}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      color: "primary.light",
                                      fontWeight: 600,
                                    }}
                                  >
                                    ISO: {region.code}
                                  </Typography>
                                </Box>
                              </Stack>

                              <Stack
                                spacing={0.5}
                                sx={{ width: "100%", pt: 0.5 }}
                              >
                                <Chip
                                  size="small"
                                  label={region.typeLabel}
                                  sx={{
                                    height: 20,
                                    fontSize: "0.68rem",
                                    fontWeight: 600,
                                    backgroundColor: "rgba(99, 102, 241, 0.15)",
                                    color: "primary.light",
                                    border: "1px solid rgba(99, 102, 241, 0.3)",
                                    alignSelf: "flex-start",
                                    maxWidth: "100%",
                                    "& .MuiChip-label": { px: 0.5 },
                                  }}
                                />
                                <Stack
                                  direction="row"
                                  justifyContent="space-between"
                                  alignItems="center"
                                  sx={{ width: "100%", pt: 0.5 }}
                                >
                                  {region.capital &&
                                    region.capital !== "N/A" && (
                                      <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ fontSize: "0.72rem" }}
                                      >
                                        🏛️ {region.capital}
                                      </Typography>
                                    )}
                                  {region.population !== undefined &&
                                    region.population > 0 && (
                                      <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ fontSize: "0.72rem", ml: "auto" }}
                                      >
                                        👥 {region.population.toLocaleString()}
                                      </Typography>
                                    )}
                                </Stack>
                              </Stack>
                            </CardActionArea>
                          </Card>
                        );
                      })}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}

          {/* Timezones */}
          {country.timezones && country.timezones.length > 0 && (
            <Grid size={{ xs: 12 }}>
              <Card variant="outlined" sx={{ p: 1 }}>
                <CardContent
                  sx={{ display: "flex", flexDirection: "column", gap: 2 }}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700 }}
                    >
                      ⏰ Timezones
                    </Typography>
                    <Chip
                      label={`${country.timezones.length} ${country.timezones.length === 1 ? "Zone" : "Zones"}`}
                      size="small"
                      color="primary"
                      variant="outlined"
                      sx={{ fontWeight: 700, height: 22, fontSize: "0.75rem" }}
                    />
                  </Stack>
                  <Divider />
                  <Stack direction="row" flexWrap="wrap" gap={1}>
                    {country.timezones.map((tz) => (
                      <Chip
                        key={tz}
                        label={tz}
                        size="small"
                        variant="outlined"
                        sx={{
                          fontWeight: 600,
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderColor: "rgba(255, 255, 255, 0.15)",
                        }}
                      />
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Largest Cities & Urban Centers */}
          <Grid size={{ xs: 12 }}>
            <LargestCitiesSection country={country} />
          </Grid>

          {/* Top Posh Neighborhoods */}
          <Grid size={{ xs: 12 }}>
            <PoshNeighborhoodsSection country={country} />
          </Grid>

          {/* Aviation & Airports */}
          <Grid size={{ xs: 12 }}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <FlightTakeoffIcon sx={{ color: "primary.main" }} />
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700 }}
                    >
                      Aviation & Airports
                    </Typography>
                    {country.airports && (
                      <Chip
                        label={`${country.airports.active.toLocaleString()} Active`}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{
                          fontWeight: 700,
                          height: 22,
                          fontSize: "0.75rem",
                        }}
                      />
                    )}
                  </Stack>
                  <Typography
                    component="a"
                    href="https://davidmegginson.github.io/ourairports-data/"
                    target="_blank"
                    rel="noreferrer"
                    variant="caption"
                    sx={{
                      color: "text.secondary",
                      textDecoration: "none",
                      "&:hover": {
                        color: "primary.main",
                        textDecoration: "underline",
                      },
                    }}
                  >
                    Source: OurAirports Data ↗
                  </Typography>
                </Stack>
                <Divider />

                {country.airports && country.airports.total > 0 ? (
                  <Stack spacing={3}>
                    {/* Stats Grid */}
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, 1fr)",
                          sm: "repeat(3, 1fr)",
                          md: "repeat(6, 1fr)",
                        },
                        gap: 1.5,
                      }}
                    >
                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "primary.light" }}
                        >
                          {country.airports.active.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Total Active
                        </Typography>
                      </Paper>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "#38bdf8" }}
                        >
                          {country.airports.large.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Large Hubs
                        </Typography>
                      </Paper>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "#a855f7" }}
                        >
                          {country.airports.medium.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Medium / Regional
                        </Typography>
                      </Paper>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "#94a3b8" }}
                        >
                          {country.airports.small.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Small Airfields
                        </Typography>
                      </Paper>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "#f59e0b" }}
                        >
                          {country.airports.heliport.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Heliports
                        </Typography>
                      </Paper>

                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          textAlign: "center",
                          backgroundColor: "rgba(15, 23, 42, 0.5)",
                          borderRadius: 2,
                        }}
                      >
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 800, color: "#10b981" }}
                        >
                          {country.airports.scheduled.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Scheduled Routes
                        </Typography>
                      </Paper>
                    </Box>

                    {/* Aviation Extremes: Highest & Lowest Airfields */}
                    {(country.airports.highestAirport ||
                      country.airports.lowestAirport) && (
                      <Paper
                        variant="outlined"
                        sx={{
                          p: 1.75,
                          backgroundColor: "rgba(15, 23, 42, 0.45)",
                          borderRadius: 2,
                          borderColor: "rgba(255, 255, 255, 0.08)",
                        }}
                      >
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={2}
                          divider={
                            <Divider
                              orientation="vertical"
                              flexItem
                              sx={{ display: { xs: "none", sm: "block" } }}
                            />
                          }
                        >
                          {country.airports.highestAirport && (
                            <Box
                              sx={{
                                flex: 1,
                                minWidth: 0,
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                              }}
                            >
                              <Box
                                sx={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 1.5,
                                  backgroundColor: "rgba(56, 189, 248, 0.12)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: "#38bdf8",
                                  flexShrink: 0,
                                }}
                              >
                                <TerrainIcon fontSize="small" />
                              </Box>
                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  spacing={1}
                                >
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                      textTransform: "uppercase",
                                      letterSpacing: 0.5,
                                      fontWeight: 700,
                                    }}
                                  >
                                    Highest Airfield / Airport
                                  </Typography>
                                  <Chip
                                    label={`${country.airports.highestAirport.elevationFt.toLocaleString()} ft (${Math.round(country.airports.highestAirport.elevationFt * 0.3048).toLocaleString()} m)`}
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: "0.7rem",
                                      fontWeight: 700,
                                      backgroundColor:
                                        "rgba(56, 189, 248, 0.15)",
                                      color: "#38bdf8",
                                    }}
                                  />
                                </Stack>
                                <Typography
                                  variant="body2"
                                  sx={{
                                    fontWeight: 600,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                  title={country.airports.highestAirport.name}
                                >
                                  {country.airports.highestAirport.name}
                                  {country.airports.highestAirport.iata &&
                                    ` (${country.airports.highestAirport.iata})`}
                                </Typography>
                              </Box>
                            </Box>
                          )}

                          {country.airports.lowestAirport && (
                            <Box
                              sx={{
                                flex: 1,
                                minWidth: 0,
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                              }}
                            >
                              <Box
                                sx={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 1.5,
                                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: "#10b981",
                                  flexShrink: 0,
                                }}
                              >
                                <FlightTakeoffIcon fontSize="small" />
                              </Box>
                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  spacing={1}
                                >
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                      textTransform: "uppercase",
                                      letterSpacing: 0.5,
                                      fontWeight: 700,
                                    }}
                                  >
                                    Lowest Airfield / Airport
                                  </Typography>
                                  <Chip
                                    label={`${country.airports.lowestAirport.elevationFt.toLocaleString()} ft (${Math.round(country.airports.lowestAirport.elevationFt * 0.3048).toLocaleString()} m)`}
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: "0.7rem",
                                      fontWeight: 700,
                                      backgroundColor:
                                        "rgba(16, 185, 129, 0.15)",
                                      color: "#10b981",
                                    }}
                                  />
                                </Stack>
                                <Typography
                                  variant="body2"
                                  sx={{
                                    fontWeight: 600,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                  title={country.airports.lowestAirport.name}
                                >
                                  {country.airports.lowestAirport.name}
                                  {country.airports.lowestAirport.iata &&
                                    ` (${country.airports.lowestAirport.iata})`}
                                </Typography>
                              </Box>
                            </Box>
                          )}
                        </Stack>
                      </Paper>
                    )}

                    {/* Major Airports List */}
                    {country.airports.majorAirports &&
                      country.airports.majorAirports.length > 0 && (
                        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
                          <Stack
                            direction={{ xs: "column", sm: "row" }}
                            alignItems={{ xs: "flex-start", sm: "center" }}
                            justifyContent="space-between"
                            gap={1.5}
                          >
                            <Typography
                              variant="subtitle2"
                              sx={{ fontWeight: 700, color: "text.secondary" }}
                            >
                              🛫 Major & Regional Airports (
                              {country.airports.majorAirports.length})
                            </Typography>

                            {country.airports.majorAirports.length > 6 && (
                              <TextField
                                size="small"
                                placeholder="Filter airports / IATA..."
                                value={airportSearch}
                                onChange={(e) =>
                                  setAirportSearch(e.target.value)
                                }
                                InputProps={{
                                  startAdornment: (
                                    <InputAdornment position="start">
                                      <SearchIcon
                                        fontSize="small"
                                        sx={{ color: "text.secondary" }}
                                      />
                                    </InputAdornment>
                                  ),
                                  endAdornment: airportSearch ? (
                                    <InputAdornment position="end">
                                      <IconButton
                                        size="small"
                                        onClick={() => setAirportSearch("")}
                                        aria-label="Clear filter"
                                      >
                                        <ClearIcon fontSize="small" />
                                      </IconButton>
                                    </InputAdornment>
                                  ) : null,
                                  sx: {
                                    fontSize: "0.8rem",
                                    height: 32,
                                    borderRadius: 2,
                                    backgroundColor: "rgba(15, 23, 42, 0.6)",
                                  },
                                }}
                                sx={{
                                  width: { xs: "100%", sm: 240 },
                                }}
                              />
                            )}
                          </Stack>

                          {displayedAirports.length === 0 ? (
                            <Paper
                              variant="outlined"
                              sx={{
                                p: 3,
                                textAlign: "center",
                                backgroundColor: "rgba(15, 23, 42, 0.4)",
                                borderRadius: 2,
                                borderStyle: "dashed",
                              }}
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                No airports found matching &ldquo;
                                {airportSearch}&rdquo;.
                              </Typography>
                            </Paper>
                          ) : (
                            <Box
                              sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                  xs: "repeat(1, minmax(0, 1fr))",
                                  sm: "repeat(2, minmax(0, 1fr))",
                                  md: "repeat(2, minmax(0, 1fr))",
                                  lg: "repeat(auto-fill, minmax(310px, 1fr))",
                                },
                                gap: 1.25,
                                minWidth: 0,
                              }}
                            >
                              {displayedAirports.map((airport, idx) => (
                                <Paper
                                  key={`${airport.name}-${idx}`}
                                  variant="outlined"
                                  sx={{
                                    p: 1.5,
                                    backgroundColor: "rgba(15, 23, 42, 0.6)",
                                    borderColor: "rgba(255, 255, 255, 0.08)",
                                    borderRadius: 2,
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                    gap: 1,
                                    minWidth: 0,
                                    overflow: "hidden",
                                  }}
                                >
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "flex-start",
                                      justifyContent: "space-between",
                                      gap: 1,
                                      minWidth: 0,
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        minWidth: 0,
                                        flexGrow: 1,
                                        overflow: "hidden",
                                      }}
                                    >
                                      <Typography
                                        variant="body2"
                                        sx={{
                                          fontWeight: 600,
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                        title={airport.name}
                                      >
                                        {airport.name}
                                      </Typography>
                                      {airport.municipality && (
                                        <Typography
                                          variant="caption"
                                          color="text.secondary"
                                          sx={{
                                            display: "block",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                          }}
                                          title={airport.municipality}
                                        >
                                          📍 {airport.municipality}
                                        </Typography>
                                      )}
                                    </Box>
                                    {airport.iata ? (
                                      <Chip
                                        label={airport.iata}
                                        size="small"
                                        sx={{
                                          flexShrink: 0,
                                          fontWeight: 700,
                                          fontSize: "0.75rem",
                                          backgroundColor:
                                            airport.type === "large_airport"
                                              ? "rgba(99, 102, 241, 0.25)"
                                              : "rgba(148, 163, 184, 0.15)",
                                          color:
                                            airport.type === "large_airport"
                                              ? "primary.light"
                                              : "text.secondary",
                                          border: "1px solid",
                                          borderColor:
                                            airport.type === "large_airport"
                                              ? "rgba(99, 102, 241, 0.4)"
                                              : "rgba(255, 255, 255, 0.1)",
                                        }}
                                      />
                                    ) : airport.icao ? (
                                      <Chip
                                        label={airport.icao}
                                        size="small"
                                        variant="outlined"
                                        sx={{
                                          flexShrink: 0,
                                          fontSize: "0.7rem",
                                        }}
                                      />
                                    ) : null}
                                  </Box>

                                  {/* Airport Details Bar: Elevation & Links */}
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      pt: 0.5,
                                      borderTop:
                                        "1px solid rgba(255, 255, 255, 0.05)",
                                      fontSize: "0.75rem",
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 0.5,
                                      }}
                                    >
                                      {airport.elevationFt !== undefined && (
                                        <Typography
                                          variant="caption"
                                          sx={{
                                            color: "text.secondary",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 0.25,
                                          }}
                                        >
                                          <TerrainIcon
                                            sx={{
                                              fontSize: 13,
                                              color: "text.secondary",
                                            }}
                                          />
                                          {airport.elevationFt.toLocaleString()}{" "}
                                          ft (
                                          {Math.round(
                                            airport.elevationFt * 0.3048,
                                          ).toLocaleString()}{" "}
                                          m)
                                        </Typography>
                                      )}
                                    </Box>

                                    <Stack
                                      direction="row"
                                      spacing={1}
                                      alignItems="center"
                                    >
                                      {airport.wikipedia && (
                                        <Typography
                                          component="a"
                                          href={airport.wikipedia}
                                          target="_blank"
                                          rel="noreferrer"
                                          variant="caption"
                                          sx={{
                                            color: "primary.light",
                                            textDecoration: "none",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 0.25,
                                            "&:hover": {
                                              textDecoration: "underline",
                                            },
                                          }}
                                        >
                                          Wikipedia
                                          <OpenInNewIcon
                                            sx={{ fontSize: 11 }}
                                          />
                                        </Typography>
                                      )}
                                      {airport.website && (
                                        <Typography
                                          component="a"
                                          href={airport.website}
                                          target="_blank"
                                          rel="noreferrer"
                                          variant="caption"
                                          sx={{
                                            color: "text.secondary",
                                            textDecoration: "none",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 0.25,
                                            "&:hover": {
                                              color: "primary.light",
                                              textDecoration: "underline",
                                            },
                                          }}
                                        >
                                          Website
                                          <OpenInNewIcon
                                            sx={{ fontSize: 11 }}
                                          />
                                        </Typography>
                                      )}
                                    </Stack>
                                  </Box>
                                </Paper>
                              ))}
                            </Box>
                          )}

                          {!airportSearch.trim() &&
                            filteredMajorAirports.length > 12 && (
                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "center",
                                  pt: 1,
                                }}
                              >
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() =>
                                    setShowAllAirports((prev) => !prev)
                                  }
                                  endIcon={
                                    showAllAirports ? (
                                      <ExpandLessIcon />
                                    ) : (
                                      <ExpandMoreIcon />
                                    )
                                  }
                                  sx={{
                                    textTransform: "none",
                                    borderRadius: 2,
                                    borderColor: "rgba(255, 255, 255, 0.15)",
                                    color: "text.primary",
                                    "&:hover": {
                                      borderColor: "primary.main",
                                      backgroundColor:
                                        "rgba(99, 102, 241, 0.1)",
                                    },
                                  }}
                                >
                                  {showAllAirports
                                    ? "Show fewer airports"
                                    : `Show all ${filteredMajorAirports.length} airports`}
                                </Button>
                              </Box>
                            )}
                        </Stack>
                      )}
                  </Stack>
                ) : (
                  <Typography
                    color="text.secondary"
                    sx={{ fontStyle: "italic", fontSize: "0.9rem" }}
                  >
                    No commercial airports or registered airfields recorded for
                    this territory.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Bordering Nations */}
          <Grid size={{ xs: 12 }}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <CardContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography
                      variant="h6"
                      component="h2"
                      sx={{ fontWeight: 700 }}
                    >
                      🗺️ Bordering Nations
                    </Typography>
                    <Chip
                      label={country.borders ? country.borders.length : 0}
                      size="small"
                      color={
                        country.borders && country.borders.length > 0
                          ? "primary"
                          : "default"
                      }
                      variant="outlined"
                      sx={{
                        fontWeight: 700,
                        height: 22,
                        fontSize: "0.75rem",
                      }}
                    />
                  </Stack>

                  {country.borders && country.borders.length > 0 && (
                    <Button
                      component={RouterLink}
                      to={`/compare?c=${[country.code, ...country.borders.slice(0, 3).map((b) => code3ToCountryMap.get(b)?.code || b)].join(",")}`}
                      startIcon={<CompareArrowsIcon />}
                      size="small"
                      variant="outlined"
                      sx={{
                        fontSize: "0.75rem",
                        borderColor: "rgba(255, 255, 255, 0.15)",
                        "&:hover": { borderColor: "primary.light" },
                      }}
                    >
                      Compare with Neighbors
                    </Button>
                  )}
                </Stack>
                <Divider />
                {country.borders && country.borders.length > 0 ? (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "repeat(2, 1fr)",
                        sm: "repeat(3, 1fr)",
                        md: "repeat(4, 1fr)",
                      },
                      gap: 1.5,
                    }}
                  >
                    {country.borders.map((bCode) => {
                      const neighbor = code3ToCountryMap.get(
                        bCode.toUpperCase(),
                      );
                      if (neighbor) {
                        return (
                          <Button
                            key={bCode}
                            component={RouterLink}
                            to={`/country/${neighbor.code.toLowerCase()}`}
                            variant="outlined"
                            size="small"
                            sx={{
                              justifyContent: "flex-start",
                              p: 1,
                              backgroundColor: "rgba(15, 23, 42, 0.6)",
                              borderColor: "rgba(255, 255, 255, 0.1)",
                              "&:hover": {
                                borderColor: "primary.main",
                                backgroundColor: "rgba(99, 102, 241, 0.15)",
                              },
                            }}
                          >
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={1}
                              sx={{ width: "100%", overflow: "hidden" }}
                            >
                              <Typography
                                sx={{ fontSize: "1.2rem", lineHeight: 1 }}
                              >
                                {getCountryEmoji(neighbor.code)}
                              </Typography>
                              <Typography
                                variant="body2"
                                sx={{
                                  flexGrow: 1,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  textAlign: "left",
                                }}
                              >
                                {neighbor.name}
                              </Typography>
                              <Chip
                                label={neighbor.code}
                                size="small"
                                sx={{
                                  height: 18,
                                  fontSize: "0.65rem",
                                  fontWeight: 700,
                                  "& .MuiChip-label": { px: 0.5 },
                                }}
                              />
                            </Stack>
                          </Button>
                        );
                      }
                      return (
                        <Chip
                          key={bCode}
                          label={bCode}
                          variant="outlined"
                          size="small"
                        />
                      );
                    })}
                  </Box>
                ) : (
                  <Typography
                    color="text.secondary"
                    sx={{ fontStyle: "italic", fontSize: "0.9rem" }}
                  >
                    None (Island or territory with no land borders)
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Stack>
    </Container>
  );
}
