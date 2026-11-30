import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_API_URL}/api/tmdb/${id}`)
      .then((response) => {
        setMovie(response.data);
        setLoading(false);
      })
      .catch((error) => {
        console.log(error);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <h2>Loading movie details...</h2>;

  if (!movie) return <h2>Movie not found!</h2>;

  return (
    <div className="details-page">

      <button onClick={() => navigate("/")}>
        ← Back to Movies
      </button>

      <div className="details-container">

        <img
          src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
          alt={movie.title}
        />

        <div className="details-info">

          <h1>{movie.title}</h1>

          <p>⭐ Rating: {movie.vote_average?.toFixed(1)}/10</p>

          <p>Release Date: {movie.release_date}</p>

          <p>Runtime: {movie.runtime} minutes</p>

          <p>Genres: {movie.genres?.map(g => g.name).join(", ")}</p>

          <h3>Overview</h3>

          <p>{movie.overview}</p>

          <button onClick={() => navigate(`/booking/${movie.id}`)}>
            Book Tickets 🎟️
          </button>

        </div>

      </div>

    </div>
  );
}

export default MovieDetails;