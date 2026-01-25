import axios from 'axios';
import express from 'express'

const app = express()

const url = "https://render-coldstart-ay0a.onrender.com"

const interval = 30000;

function reloadWebsite() {
    axios.get(url).then((response) => {
        console.log("website reloaded");
    }).catch((error) => {
        console.log("Error", error.message);
    })
}

setInterval(reloadWebsite, interval);

app.get("/", (req, res) => {
    res.send("hello world")
})

const port = 4000;

app.listen(port, () => {
    console.log(`server is running on port ${port}`);
})