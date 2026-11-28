import { useState } from "react";
import { useGifSearch } from "./hooks/useGifSearch";
import "./App.css";

const suggestions = ["reacciones", "gatos", "celebración", "perros", "amor"];
const skeletons = Array.from({ length: 12 }, (_, index) => index);

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>;
}

function GifCard({ gif }) {
  const rendition = gif.images?.fixed_width_downsampled || gif.images?.fixed_width || gif.images?.downsized_medium || gif.images?.original;
  if (!rendition?.url) return null;

  const title = gif.title?.trim() || `GIF de ${gif.username || "GIPHY"}`;
  const source = gif.url || `https://giphy.com/gifs/${gif.id}`;

  return (
    <a className="gif-card" href={source} target="_blank" rel="noreferrer" aria-label={`Abrir ${title} en GIPHY`}>
      <div className="gif-image-wrap">
        <img src={rendition.url} alt={title} loading="lazy" />
        <span className="gif-open" aria-hidden="true"><ArrowIcon /></span>
      </div>
      <div className="gif-caption">
        <span>{title}</span>
        {gif.username && <small>@{gif.username}</small>}
      </div>
    </a>
  );
}

function App() {
  const [searchText, setSearchText] = useState("gatos");
  const { gifs, query, isLoading, isLoadingMore, error, hasMore, search, loadMore } = useGifSearch("gatos");

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmed = searchText.trim();
    if (trimmed) search(trimmed);
  };

  const chooseSuggestion = (term) => {
    setSearchText(term);
    search(term);
  };

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" aria-label="Gifario, inicio">
          <span className="brand-symbol"><span>g</span><i>✳</i></span>
          <span className="brand-name">gifario<span>.</span></span>
        </a>
        <div className="topbar-note"><span className="status-dot" /> Millones de momentos para compartir</div>
        <a className="giphy-badge" href="https://giphy.com" target="_blank" rel="noreferrer">POWERED BY <b>GIPHY</b></a>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <span className="eyebrow"><span className="sparkle">✦</span> EXPRESA LO QUE SIENTES</span>
          <h1>Una imagen dice mucho.<br /><em>Un GIF lo dice todo.</em></h1>
          <p>Encuentra el GIF perfecto para cada momento.</p>
          <form className="search-form" onSubmit={submitSearch} role="search">
            <SearchIcon />
            <input aria-label="Buscar GIFs" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Busca una reacción, un tema, una idea…" maxLength={50} />
            <button type="submit" disabled={isLoading} aria-label="Buscar">Buscar <ArrowIcon /></button>
          </form>
          <div className="suggestions"><span>PRUEBA CON</span>{suggestions.map((term) => <button key={term} onClick={() => chooseSuggestion(term)}>{term}</button>)}</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="hero-orb orb-purple">✦</div><div className="hero-orb orb-yellow">✺</div>
          <div className="hero-orb orb-pink">☺</div><div className="hero-orb orb-blue">↗</div>
          <div className="hero-note note-top">✨ &nbsp; It’s a vibe</div><div className="hero-note note-bottom">MOOD: BUENAS ENERGÍAS</div>
          <div className="hero-center"><span>GIF</span><small>YOUR<br />MOOD</small></div>
        </div>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="results-heading">
          <div><span className="eyebrow">EL INTERNET EN MOVIMIENTO</span><h2>{query ? <>Resultados para <strong>“{query}”</strong></> : "Explora GIFs"}</h2></div>
          {gifs.length > 0 && <span className="result-count">{gifs.length} GIF{gifs.length === 1 ? "" : "s"}</span>}
        </div>

        {error && <div className="error-panel" role="alert"><span className="error-icon">!</span><div><b>No pudimos cargar los GIFs</b><p>{error}</p>{error.includes("VITE_GIPHY_API_KEY") && <p>Guarda tu clave en <code>.env.local</code> y reinicia Vite. Puedes crear una en <a href="https://developers.giphy.com/dashboard/" target="_blank" rel="noreferrer">developers.giphy.com</a>.</p>}<button onClick={() => search(query)}>Intentar de nuevo</button></div></div>}

        {isLoading && <div className="gif-grid" aria-label="Cargando GIFs">{skeletons.map((item) => <div className="gif-skeleton" key={item}><div /></div>)}</div>}

        {!isLoading && !error && gifs.length === 0 && <div className="empty-state"><span>◌</span><h3>No encontramos GIFs para “{query}”</h3><p>Prueba con otra palabra o una de las sugerencias de arriba.</p></div>}

        {!isLoading && gifs.length > 0 && <div className="gif-grid">{gifs.map((gif) => <GifCard key={gif.id} gif={gif} />)}</div>}

        {!isLoading && !error && hasMore && gifs.length > 0 && <div className="load-more-wrap"><button className="load-more" onClick={loadMore} disabled={isLoadingMore}>{isLoadingMore ? <><span className="button-spinner" />Cargando más</> : <>Cargar más GIFs <ArrowIcon /></>}</button></div>}
        {isLoadingMore && <div className="gif-grid more-skeletons" aria-label="Cargando más GIFs">{skeletons.slice(0, 4).map((item) => <div className="gif-skeleton" key={item}><div /></div>)}</div>}
      </section>

      <footer className="footer"><a className="footer-brand" href="#inicio">gifario<span>.</span></a><span>Encuentra el GIF para decirlo mejor.</span><a href="https://giphy.com" target="_blank" rel="noreferrer">Contenido servido por GIPHY ↗</a></footer>
    </main>
  );
}

export default App;
