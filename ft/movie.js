function GatherVariables() {
  var scripts = document.querySelectorAll("script");
  var movieData = {};

  // look through each <script> for one that contains "flashvars"
  for (var i = 0; i < scripts.length; i++) {
    var scriptText = scripts[i].textContent;

    if (scriptText.indexOf("flashvars") !== -1) {
      // crude but effective regex to match the flashvars object
      var match = scriptText.match(/flashvars\s*:\s*\{([\s\S]*?)\}\s*\}/);
      if (match) {
        var objectBody = match[1];

        // extract key-value pairs like key:"value"
        var pairs = objectBody.match(/(\w+):"([^"]*)"/g);
        if (pairs) {
          for (var j = 0; j < pairs.length; j++) {
            var parts = pairs[j].split(":");
            var key = parts[0].trim();
            var value = parts[1].trim().replace(/^"|"$/g, "");
            movieData[key] = value;
          }
        }
        break;
      }
    }
  }

  // console.log("Extracted flashvars:", movieData);
  return movieData;
}

function getLoggedInUsername() {
  var el = document.querySelector("#usernameheader");
  return el ? el.textContent.trim() : null;
}

function createDownloadXMLButton() {
  var container = document.querySelector("#movie_actions .actions");
  if (!container) return;
  if (document.getElementById("download_movie_xml_button")) return;

  var movieData = GatherVariables();
  var movieOwner = movieData["movieOwner"];
  var loggedInUser = getLoggedInUsername();

  if (!movieOwner || !loggedInUser || movieOwner !== loggedInUser) {
    console.log("FlashThemes-XML-Downloader: download button hidden (movieOwner=" + movieOwner + ", loggedInUser=" + loggedInUser + ")");
    return;
  }

  var newButton = document.createElement("div");
  newButton.className = "movie_action_button";
  newButton.id = "download_movie_xml_button";
  newButton.href = "javascript:void(0);";
  newButton.onclick = async function () {
    var movieId = movieData["movieId"];
    var movieOwnerId = movieData["movieOwnerId"];
    if (!movieId || !movieOwnerId) {
      alert("Could not extract movie ID or owner ID.");
      return;
    }

    const url = "https://flashthemes.net/goapi/getMovie/?userId=" +
      encodeURIComponent(movieOwnerId) +
      "&movieId=" +
      encodeURIComponent(movieId);

    const options = {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({ userId: movieOwnerId, movieId: movieId })
    };

    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error("Network response was not ok");
      const blob = await response.blob();

      // Fix: Remove the first byte from the blob (cross-platform zip fix)
      const arrayBuffer = await blob.arrayBuffer();
      const fixedBuffer = arrayBuffer.slice(1); // Remove first byte
      const fixedBlob = new Blob([fixedBuffer], { type: blob.type });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(fixedBlob);
      link.download = "movie.zip";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (error) {
      alert("Failed to download movie.zip: " + error);
      console.error(error);
    }
  };

  var tooltip = document.createElement("div");
  tooltip.className = "tooltip";
  tooltip.textContent = "Download movie.zip";
  newButton.appendChild(tooltip);
  container.appendChild(newButton);
}

window.addEventListener("load", function () {
  createDownloadXMLButton();
});
