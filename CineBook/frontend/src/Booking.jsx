import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [eventCode, setEventCode] = useState("ET00451914");
  const [regionCode, setRegionCode] = useState("NCR");
  const [dateCode, setDateCode] = useState("20261128");

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchShowtimes = async () => {
    if (!eventCode || !regionCode || !dateCode) {
      setError("Please fill all fields");
      return;
    }

    setLoading(true);
    setError("");
    setVenues([]);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/anakin/showtimes`,
        {
          event_code: eventCode,
          region_code: regionCode,
          date_code: dateCode
        }
      );

      const result = response.data?.data?.data;

      if (result?.venues) {
        setVenues(result.venues);
      } else {
        setError("No showtimes found. Please check the details.");
      }

    } catch (err) {
      console.error("Showtime Error:", err);
      setError("Unable to fetch showtimes. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div className="booking-page">

      <button onClick={() => navigate(-1)}>
        ← Back
      </button>

      <h1>Select Theatre & Show</h1>

      <div className="show-search">

        <input
          type="text"
          placeholder="BookMyShow Event Code"
          value={eventCode}
          onChange={(e) => setEventCode(e.target.value)}
        />

        <input
          type="text"
          placeholder="Region Code"
          value={regionCode}
          onChange={(e) => setRegionCode(e.target.value)}
        />

        <input
          type="text"
          placeholder="Date YYYYMMDD"
          value={dateCode}
          onChange={(e) => setDateCode(e.target.value)}
        />

        <button onClick={fetchShowtimes} disabled={loading}>
          {loading ? "Loading..." : "Find Showtimes"}
        </button>

      </div>

      {error && <p>{error}</p>}

      {venues.map((venue) => (
        <div className="show-card" key={venue.code}>

          <h2>{venue.name}</h2>
          <p>{venue.sub_region}</p>

          {venue.showtimes?.map((show) => (
            <div key={show.session_id} className="show-time">

              <h3>{show.time}</h3>

              <p>Screen: {show.screen_attr || "Standard"}</p>

              <p>Availability indicator: {show.availability}</p>

              <h4>Ticket Categories</h4>

              {show.categories?.map((category) => (
                <p key={category.price_code}>
                  {category.price_desc} — ₹{category.price}
                </p>
              ))}

            </div>
          ))}

        </div>
      ))}

    </div>
  );
}

export default Booking;