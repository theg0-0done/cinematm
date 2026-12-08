import { Route, Routes, useLocation } from "react-router-dom";

import Home from "./pages/Home";
import Footer from "./components/Footer";
import Movies from "./pages/AllMoviesPage";
import NavBar from "./components/NavBar";
import MoviePage from "./pages/MoviePage";
import ShowPage from "./pages/ShowPage";
import Authentication from "./pages/Authentication";
import ActorPage from "./pages/ActorPage";
import CollectionPage from "./pages/CollectionPage";
import Error404 from "./pages/Error404";
import SearchPage from "./pages/SearchPage";
import BottomTabBar from "./components/BottomTabBar";

function App() {
  // Sign-in/up is a single screen: no footer, no tab bar, no scrolling.
  const isAuth = useLocation().pathname.startsWith("/authenticate");
  return (
    <div className="app-root relative min-h-screen isolation-auto">
      <div className="ambient-bg" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[3000] focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-black focus:font-semibold"
      >
        Skip to content
      </a>
      <NavBar />
      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/:mediaType" element={<Movies />} />
          <Route path="/:mediaType/:category" element={<Movies />} />
          <Route path="/movie/:id" element={<MoviePage />} />
          <Route path="/tv/:id" element={<ShowPage />} />
          <Route path="/actor/:id" element={<ActorPage />} />
          <Route path="/collection/:id" element={<CollectionPage />} />
          <Route path="/authenticate/:method" element={<Authentication />} />
          <Route path="*" element={<Error404 />}/>
        </Routes>
      </main>
      {!isAuth && (
        <>
          <Footer />
          {/* Room for the phone/tablet tab bar so it never covers the footer */}
          <div className="lg:hidden h-[calc(58px+env(safe-area-inset-bottom))]" aria-hidden="true" />
          <BottomTabBar />
        </>
      )}
    </div>
  );
}


export default App;
