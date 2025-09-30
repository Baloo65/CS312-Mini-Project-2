import express from "express";
import path from "path";
import axios from "axios";
import { fileURLToPath } from "url";

const app = express();
const port = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "CSS")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'Pages'));

const customCombos = {
  "Alcoholic|Gin": "Gin and Tonic",
  "Alcoholic|Vodka": "Vodka Martini",
  "Alcoholic|Rum": "Malibu Twister",
  "Alcoholic|Tequila": "Long Island Iced Tea",
  "Alcoholic|Whiskey": "Bible Belt",
  "Non_Alcoholic|--Any--": "Lassi - Mango" 
};
function buildCocktailObject(drink) {
  const cocktail = {
    name: drink.strDrink,
    image: drink.strDrinkThumb,
    instructions: drink.strInstructions,
    ingredients: []
  };

  for (let i = 1; i <= 15; i++) {
    const ingredient = drink[`strIngredient${i}`];
    const measure = drink[`strMeasure${i}`];
    if (ingredient) {
      cocktail.ingredients.push(`${measure ? measure : ""} ${ingredient}`.trim());
    }
  }

  return cocktail;


}

app.get("/", async (req, res) => {
    const category = req.query.category || "";
    const ingredient = req.query.ingredient || "";

  try {

    const comboKey = `${category}|${ingredient}`;
    console.log(" comboKey:", comboKey);
    console.log(" Matching custom combo:", customCombos[comboKey]);

    if (customCombos[comboKey]) {
      const drinkName = customCombos[comboKey];
      const response = await axios.get(
        `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(drinkName)}`
      );


      if (response.data.drinks && response.data.drinks.length > 0) {
        const drink = response.data.drinks[0];
        const cocktail = buildCocktailObject(drink);
        return res.render("home", { cocktail, category, ingredient });
      }
    }


    let apiUrl;

    if (ingredient) {
      apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/filter.php?i=${ingredient}`;
    } else if (category) {
      apiUrl = `https://www.thecocktaildb.com/api/json/v1/1/filter.php?a=${category}`;
    } else {
      apiUrl = "https://www.thecocktaildb.com/api/json/v1/1/random.php";
    }

    const response = await axios.get(apiUrl);
    const drinks = response.data.drinks;

    if (!drinks || drinks.length === 0) {
      return res.render("fail");
    }

    let drink;


    if (ingredient || category) {
      for (const d of drinks) {
        const detailRes = await axios.get(
          `https://www.thecocktaildb.com/api/json/v1/1/lookup.php?i=${d.idDrink}`
        );
        if (detailRes.data.drinks && detailRes.data.drinks[0]) {
          drink = detailRes.data.drinks[0];
          break; 
        }
      }
    } else {
      drink = drinks[0];
    }

    if (!drink) {
      return res.render("fail");
    }

    const cocktail = buildCocktailObject(drink);
    res.render("home", { cocktail, category, ingredient });

  } catch (error) {
    console.error("Error fetching cocktail:", error);
    res.status(500).render("fail");
  }
});


app.get("/bars", (req, res) => {
  res.render("bars"); 
});



app.listen (port, ()=> {
    console.log(`Server running on port ${port}.`);
});