# Repository file guide

[README](../README.md) · [Architecture](../ARCHITECTURE.md) · [Tests](../TESTING.md)

Follow a delivery from [app.js](../server/app.js) through [cricket.js](../shared/cricket.js), [store.js](../server/store.js) and [hub.js](../server/hub.js) to [useLiveMatch.js](../client/features/match/useLiveMatch.js). For a disputed answer, inspect the fact lookup and model validation at the returned sequence.

The index covers source, assets and configuration in the working tree. Dependencies, build output, private settings and runtime databases are excluded.

## Repository root

| File | Responsibility |
| --- | --- |
| [.dockerignore](../.dockerignore) | Docker build exclusions |
| [.env.example](../.env.example) | Server configuration template |
| [.gitignore](../.gitignore) | Local files excluded from Git |
| [.prettierrc.json](../.prettierrc.json) | Formatting rules |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Event flow, storage and scaling |
| [DEPLOY.md](../DEPLOY.md) | Host deployment instructions |
| [Dockerfile](../Dockerfile) | Container build and startup |
| [LICENSE](../LICENSE) | Project license |
| [README.md](../README.md) | Setup, contract and feature status |
| [TESTING.md](../TESTING.md) | Verification evidence and limitations |
| [compose.yaml](../compose.yaml) | Two replicas, Redis and shared storage |
| [index.html](../index.html) | Browser HTML entry point |
| [package-lock.json](../package-lock.json) | Pinned dependency graph |
| [package.json](../package.json) | Scripts and dependency declarations |
| [playwright.config.js](../playwright.config.js) | Browser test configuration |
| [vite.config.js](../vite.config.js) | Frontend build configuration |

## .github/workflows

| File | Responsibility |
| --- | --- |
| [verify.yml](../.github/workflows/verify.yml) | Continuous integration checks |

## client

| File | Responsibility |
| --- | --- |
| [App.jsx](../client/App.jsx) | Application shell and feature panels |
| [main.jsx](../client/main.jsx) | Page routing, React mount and worker registration |
| [sw.js](../client/sw.js) | Offline shell caching |

## client/assets/animations

| File | Responsibility |
| --- | --- |
| [cricketBall.js](../client/assets/animations/cricketBall.js) | Three.js cricket ball rendering |

## client/assets/icons

| File | Responsibility |
| --- | --- |
| [.gitkeep](../client/assets/icons/.gitkeep) | Keeps icon directory in Git |

## client/assets/images

| File | Responsibility |
| --- | --- |
| [.gitkeep](../client/assets/images/.gitkeep) | Keeps image directory in Git |
| [drive.webp](../client/assets/images/drive.webp) | Batting image |
| [fans.webp](../client/assets/images/fans.webp) | Crowd image |
| [seam.webp](../client/assets/images/seam.webp) | Ball detail image |

## client/components/layout

| File | Responsibility |
| --- | --- |
| [BottomNavigation.jsx](../client/components/layout/BottomNavigation.jsx) | Mobile navigation |
| [MainLayout.jsx](../client/components/layout/MainLayout.jsx) | Provider composition and toast state |
| [Navbar.jsx](../client/components/layout/Navbar.jsx) | Top navigation |
| [Sidebar.jsx](../client/components/layout/Sidebar.jsx) | Desktop navigation |

## client/components/ui

| File | Responsibility |
| --- | --- |
| [Button.jsx](../client/components/ui/Button.jsx) | Reusable action |
| [EmptyState.jsx](../client/components/ui/EmptyState.jsx) | No-content message |
| [Input.jsx](../client/components/ui/Input.jsx) | Form field |
| [Modal.jsx](../client/components/ui/Modal.jsx) | Dialog and focus behavior |
| [Skeleton.jsx](../client/components/ui/Skeleton.jsx) | Loading placeholder |
| [Toast.jsx](../client/components/ui/Toast.jsx) | Transient feedback |

## client/constants

| File | Responsibility |
| --- | --- |
| [config.js](../client/constants/config.js) | Demo API base |
| [routes.js](../client/constants/routes.js) | Navigation labels and icons |
| [socketEvents.js](../client/constants/socketEvents.js) | Socket event names |

## client/features/ai

| File | Responsibility |
| --- | --- |
| [AIResponse.jsx](../client/features/ai/AIResponse.jsx) | Answer presentation |
| [AskMatch.jsx](../client/features/ai/AskMatch.jsx) | Question form |
| [InningsSummary.jsx](../client/features/ai/InningsSummary.jsx) | Completed innings highlights |
| [SuggestedQuestions.jsx](../client/features/ai/SuggestedQuestions.jsx) | Question shortcuts |
| [VoiceInput.jsx](../client/features/ai/VoiceInput.jsx) | Speech recognition |
| [ai.api.js](../client/features/ai/ai.api.js) | Ask request adapter |
| [useAskMatch.js](../client/features/ai/useAskMatch.js) | Question request state |

## client/features/auth

| File | Responsibility |
| --- | --- |
| [Login.jsx](../client/features/auth/Login.jsx) | Sign-in form |
| [Signup.jsx](../client/features/auth/Signup.jsx) | Registration form |
| [UserMenu.jsx](../client/features/auth/UserMenu.jsx) | Account actions and admin control |
| [auth.api.js](../client/features/auth/auth.api.js) | Session requests |
| [useAuth.js](../client/features/auth/useAuth.js) | Auth context access |

## client/features/chat

| File | Responsibility |
| --- | --- |
| [ChatInput.jsx](../client/features/chat/ChatInput.jsx) | Message composer |
| [ChatMessage.jsx](../client/features/chat/ChatMessage.jsx) | Individual message |
| [FanChat.jsx](../client/features/chat/FanChat.jsx) | Chat panel |
| [chat.api.js](../client/features/chat/chat.api.js) | Message submission |
| [useChat.js](../client/features/chat/useChat.js) | Chat state and errors |

## client/features/commentary

| File | Responsibility |
| --- | --- |
| [BallCard.jsx](../client/features/commentary/BallCard.jsx) | Single delivery |
| [CommentaryFeed.jsx](../client/features/commentary/CommentaryFeed.jsx) | Delivery list |
| [CommentaryFilter.jsx](../client/features/commentary/CommentaryFilter.jsx) | Event filters |
| [OverSummary.jsx](../client/features/commentary/OverSummary.jsx) | Over totals |

## client/features/insights

| File | Responsibility |
| --- | --- |
| [MatchInsights.jsx](../client/features/insights/MatchInsights.jsx) | Insights panel |
| [MomentumChart.jsx](../client/features/insights/MomentumChart.jsx) | Momentum visualization |
| [OverForecast.jsx](../client/features/insights/OverForecast.jsx) | Bucket probabilities display |
| [RunRateChart.jsx](../client/features/insights/RunRateChart.jsx) | Scoring pace plot |
| [forecast.js](../client/features/insights/forecast.js) | Probability calculation |

## client/features/leaderboard

| File | Responsibility |
| --- | --- |
| [Leaderboard.jsx](../client/features/leaderboard/Leaderboard.jsx) | Standings panel |
| [RankingRow.jsx](../client/features/leaderboard/RankingRow.jsx) | Fan rank display |
| [leaderboard.api.js](../client/features/leaderboard/leaderboard.api.js) | Standings request |

## client/features/match

| File | Responsibility |
| --- | --- |
| [BallFlight.jsx](../client/features/match/BallFlight.jsx) | Delivery animation |
| [LiveScore.jsx](../client/features/match/LiveScore.jsx) | Score display |
| [MatchHeader.jsx](../client/features/match/MatchHeader.jsx) | Match identity and status |
| [MatchTabs.jsx](../client/features/match/MatchTabs.jsx) | Panel selection |
| [Outcome.jsx](../client/features/match/Outcome.jsx) | Delivery result |
| [RecentBalls.jsx](../client/features/match/RecentBalls.jsx) | Recent outcomes |
| [Stadium.jsx](../client/features/match/Stadium.jsx) | Ground illustration |
| [match.api.js](../client/features/match/match.api.js) | Snapshot and admin requests |
| [useLiveMatch.js](../client/features/match/useLiveMatch.js) | Replay, state reconciliation and live updates |

## client/features/notifications

| File | Responsibility |
| --- | --- |
| [NotificationBell.jsx](../client/features/notifications/NotificationBell.jsx) | Alert control |
| [notification.api.js](../client/features/notifications/notification.api.js) | Subscription requests |
| [useNotifications.js](../client/features/notifications/useNotifications.js) | Browser notification lifecycle |

## client/features/predictions

| File | Responsibility |
| --- | --- |
| [PredictionCard.jsx](../client/features/predictions/PredictionCard.jsx) | Bucket selection |
| [PredictionHistory.jsx](../client/features/predictions/PredictionHistory.jsx) | Past picks and points |
| [prediction.api.js](../client/features/predictions/prediction.api.js) | Prediction requests |
| [usePrediction.js](../client/features/predictions/usePrediction.js) | Selection and submission state |

## client/features/scorecard

| File | Responsibility |
| --- | --- |
| [BattingTable.jsx](../client/features/scorecard/BattingTable.jsx) | Batter statistics |
| [BowlingTable.jsx](../client/features/scorecard/BowlingTable.jsx) | Bowler figures |
| [Partnership.jsx](../client/features/scorecard/Partnership.jsx) | Current stand |
| [Scorecard.jsx](../client/features/scorecard/Scorecard.jsx) | Scorecard composition |

## client/hooks

| File | Responsibility |
| --- | --- |
| [useDebounce.js](../client/hooks/useDebounce.js) | Delayed value updates |
| [useMediaQuery.js](../client/hooks/useMediaQuery.js) | Responsive query state |
| [useOnlineStatus.js](../client/hooks/useOnlineStatus.js) | Network availability |

## client/pages

| File | Responsibility |
| --- | --- |
| [Landing.jsx](../client/pages/Landing.jsx) | Home page |
| [LiveRoom.jsx](../client/pages/LiveRoom.jsx) | External fixture details |
| [LiveScores.jsx](../client/pages/LiveScores.jsx) | External fixture browser |
| [MatchCenter.jsx](../client/pages/MatchCenter.jsx) | Demo match panels |

## client/providers

| File | Responsibility |
| --- | --- |
| [AuthProvider.jsx](../client/providers/AuthProvider.jsx) | Shared session state |
| [MatchProvider.jsx](../client/providers/MatchProvider.jsx) | Shared match state |

## client/services

| File | Responsibility |
| --- | --- |
| [api.js](../client/services/api.js) | HTTP request handling |
| [socket.js](../client/services/socket.js) | WebSocket URL and cursor |
| [storage.js](../client/services/storage.js) | Browser persistence |

## client/styles

| File | Responsibility |
| --- | --- |
| [globals.css](../client/styles/globals.css) | Shared UI rules |
| [landing.css](../client/styles/landing.css) | Home page presentation |
| [scores.css](../client/styles/scores.css) | External scores presentation |
| [variables.css](../client/styles/variables.css) | Design tokens |

## client/utils

| File | Responsibility |
| --- | --- |
| [formatScore.js](../client/utils/formatScore.js) | Runs and wickets formatting |
| [formatTime.js](../client/utils/formatTime.js) | Timestamp formatting |

## deploy

| File | Responsibility |
| --- | --- |
| [krikbuzz.nginx](../deploy/krikbuzz.nginx) | Reverse proxy and socket upgrades |
| [up.sh](../deploy/up.sh) | Deployment and health checks |

## docs

| File | Responsibility |
| --- | --- |
| [FILES.md](../docs/FILES.md) | This source index |
| [TELEGRAM.md](../docs/TELEGRAM.md) | Bot configuration and command menu |

## public

| File | Responsibility |
| --- | --- |
| [icon-192.png](../public/icon-192.png) | Install icon |
| [icon-512.png](../public/icon-512.png) | Large install icon |
| [manifest.webmanifest](../public/manifest.webmanifest) | PWA metadata |
| [mark.svg](../public/mark.svg) | Brand graphic |

## server

| File | Responsibility |
| --- | --- |
| [app.js](../server/app.js) | HTTP contract and simulation orchestration |
| [auth.js](../server/auth.js) | Passwords, sessions and roles |
| [bot.js](../server/bot.js) | Telegram polling, keyboard, match commands and alert preferences |
| [check-ai.js](../server/check-ai.js) | Real provider smoke checks |
| [hub.js](../server/hub.js) | Socket replay and Redis distribution |
| [intelligence.js](../server/intelligence.js) | Model adapter, validation and fallbacks |
| [live-room.js](../server/live-room.js) | External snapshot history, picks and questions |
| [lookup.js](../server/lookup.js) | Roster and over evidence lookup |
| [main.js](../server/main.js) | Startup and graceful shutdown |
| [practice.js](../server/practice.js) | Isolated test accounts |
| [push.js](../server/push.js) | Web Push registration and delivery |
| [scores.js](../server/scores.js) | CricketData polling and digest selection |
| [store.js](../server/store.js) | SQLite schema, snapshots and settlement |
| [telegram.js](../server/telegram.js) | Outbound messages and daily allowance |
| [vapid.js](../server/vapid.js) | Generate browser push keys |

## shared

| File | Responsibility |
| --- | --- |
| [cricket.js](../shared/cricket.js) | Shared cricket rules and prediction windows |

## test

| File | Responsibility |
| --- | --- |
| [contract.test.js](../test/contract.test.js) | API and integration checks |
| [cricket.test.js](../test/cricket.test.js) | Scoring rule tests |
| [fan.spec.js](../test/fan.spec.js) | Browser fan journey |
| [landing.spec.js](../test/landing.spec.js) | Landing page browser checks |
| [load.js](../test/load.js) | Fan-out latency and replay harness |
| [scores.test.js](../test/scores.test.js) | External score integration tests |
| [telegram.test.js](../test/telegram.test.js) | Telegram configuration and quota tests |
