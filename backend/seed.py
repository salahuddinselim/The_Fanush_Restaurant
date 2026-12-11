"""Run once to seed the database with an admin user and default content."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, init_db
from app import models
from app.auth import hash_password, password_problem

init_password = os.environ.get("ADMIN_INIT_PASSWORD")
if not init_password:
    print("ERROR: Set ADMIN_INIT_PASSWORD environment variable before seeding.", file=sys.stderr)
    sys.exit(1)
if problem := password_problem(init_password):
    print(f"ERROR: ADMIN_INIT_PASSWORD is too weak. {problem}.", file=sys.stderr)
    sys.exit(1)

# Only after the password is accepted, so a refused one never leaves an empty database behind.
init_db()
db = SessionLocal()

admin_user = db.query(models.User).filter(models.User.username == "admin").first()
if not admin_user:
    db.add(models.User(username="admin", hashed_password=hash_password(init_password)))
    print("Created admin user  username=admin")
else:
    admin_user.hashed_password = hash_password(init_password)
    print("Updated admin password  username=admin")

defaults = {
    "restaurant_name": "The Fanus Restaurant",
    "tagline": "Honest Italian cooking, made fresh every day.",
    "description": "Pasta, risotto, burgers and grill classics served in the heart of Gosnells. Family-friendly, women-owned, and proud to feed the neighbourhood.",
    "address": "2310 Albany Hwy, Gosnells WA 6110",
    "phone": "+61 411 074 381",
    "email": "",  # hidden on the site until a working address is set in Site Settings
    "hero_image_url": "",
    "logo_url": "",
    "location_label": "Gosnells · Western Australia",
    "cta_text": "Call to Order",
    "parking_info": "Free on-site parking at rear & wheelchair accessible",
}
for key, value in defaults.items():
    if not db.query(models.SiteConfig).filter(models.SiteConfig.key == key).first():
        db.add(models.SiteConfig(key=key, value=value))

# Hours on the restaurant's Google listing (checked 2026-12-11): Mon-Sat 10:30-21:00, Sunday closed
hours_data = [(day, "10:30", "21:00", False) for day in range(6)] + [
    (6, None, None, True),
]
for dow, open_t, close_t, closed in hours_data:
    if not db.query(models.BusinessHour).filter(models.BusinessHour.day_of_week == dow).first():
        db.add(models.BusinessHour(day_of_week=dow, open_time=open_t, close_time=close_t, is_closed=closed))

# image_url=None shows an icon. Stock photos are used only where they show the same kind of dish.
if not db.query(models.MenuCategory).first():
    most_ordered  = models.MenuCategory(name="Most Ordered",  display_order=1)
    drinks        = models.MenuCategory(name="Drinks",         display_order=2)
    rice_dishes   = models.MenuCategory(name="Rice Dishes",    display_order=3)
    sides         = models.MenuCategory(name="Sides",          display_order=4)
    burgers       = models.MenuCategory(name="Burgers",        display_order=5)
    grill         = models.MenuCategory(name="Grill",          display_order=6)
    pasta         = models.MenuCategory(name="Pasta",          display_order=7)

    db.add_all([most_ordered, drinks, rice_dishes, sides, burgers, grill, pasta])
    db.flush()

    db.add_all([
        # ----- Most Ordered -----
        models.MenuItem(category_id=most_ordered.id, display_order=1,
            name="Parma Chicken", price=20.00,
            description="Crumbed chicken breast, napolitana sauce, melted mozzarella, served with chips.", image_url=None),
        models.MenuItem(category_id=most_ordered.id, display_order=2,
            name="Soul Burger with Fries", price=20.00,
            description="Crispy buttermilk fried chicken, cheese, red onion, tomato, garlic aioli, crispy lettuce in a brioche bun with fries.", image_url=None),
        models.MenuItem(category_id=most_ordered.id, display_order=3,
            name="Garden Salad", price=5.00,
            description="Fresh mixed greens with seasonal vegetables.",
            image_url="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=4,
            name="Pollo Al Funghi", price=23.00,
            description="Pan-fried free-range chicken and mushroom cooked in rich creamy garlic sauce with penne, finished with parmesan and parsley.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=5,
            name="Spaghetti Bolognaise", price=20.00,
            description="Homemade fresh bolognese sauce, parmesan cheese, parsley, and spaghetti pasta.",
            image_url="https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=6,
            name="Cheesy Garlic Bread", price=10.00,
            description="3 slices of crusty Italian bread with garlic butter and melted cheese.",
            image_url="https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=7,
            name="Kids' Pasta", price=10.00,
            description="Pasta served with butter or tomato sauce, tailored for a child's palate.",
            image_url="https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=8,
            name="Chips", price=7.00,
            description="Thinly sliced potatoes, fried until crispy and seasoned with sea salt.",
            image_url="https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=9,
            name="Chicken and Mushroom Risotto", price=24.00,
            description="Pan-fried free-range chicken and mushroom cooked in rich creamy garlic sauce with arborio rice.",
            image_url="https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=10,
            name="Steak Burger with Fries", price=24.00,
            description="Homemade grilled beef, sliced red onion, sliced tomato, garlic aioli, and crispy lettuce in a brioche bun with fries.",
            image_url="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=most_ordered.id, display_order=11,
            name="Chicken Steak", price=23.00,
            description="Grilled chicken breast served with creamy mash potato, chips, or salad and garlic sauce.", image_url=None),
        models.MenuItem(category_id=most_ordered.id, display_order=12,
            name="Carbonara Pasta", price=22.00,
            description="Pan-fried turkey ham and mushroom cooked in rich creamy garlic sauce with fettuccine, finished with parmesan and parsley.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),

        # ----- Drinks -----
        models.MenuItem(category_id=drinks.id, display_order=1,
            name="Mango Thick Shake", price=7.00,
            description="Blended with ripe mango and milk — creamy texture with rich mango flavour.", image_url=None),
        models.MenuItem(category_id=drinks.id, display_order=2,
            name="Banana Thick Shake", price=7.00,
            description="Blended with ripe bananas, rich ice cream, and a touch of milk.", image_url=None),
        models.MenuItem(category_id=drinks.id, display_order=3,
            name="Chocolate Thick Shake", price=7.00,
            description="Rich chocolate ice cream blended with full cream milk, topped with whipped cream.",
            image_url="https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=drinks.id, display_order=4,
            name="Vanilla Thick Shake", price=7.00,
            description="Creamy vanilla ice cream blended with full cream milk.", image_url=None),
        models.MenuItem(category_id=drinks.id, display_order=5,
            name="Variety of Coke 375ml", price=4.00,
            description="A 375ml can of Coca-Cola — selection of varieties available.",
            image_url="https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&q=70&auto=format&fit=crop"),

        # ----- Rice Dishes -----
        models.MenuItem(category_id=rice_dishes.id, display_order=1,
            name="Garlic Prawns with Rice", price=20.00,
            description="Pan-fried garlic prawns cooked in rich creamy garlic sauce with steamed arborio rice.",
            image_url="/static/photos/garlic-prawns-rice.webp"),
        models.MenuItem(category_id=rice_dishes.id, display_order=2,
            name="Chili Prawn with Rice", price=20.00,
            description="Pan-fried prawns, chili, tomato, and parsley cooked in rich napolitana sauce with garlic bread or steamed rice.", image_url=None),
        models.MenuItem(category_id=rice_dishes.id, display_order=3,
            name="Veggie Risotto", price=20.00,
            description="Pan-fried garlic, onion, and olives cooked in rich creamy sauce with arborio rice.",
            image_url="https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=rice_dishes.id, display_order=4,
            name="Prawn Risotto", price=25.00,
            description="Pan-fried garlic and onion cooked in rich creamy garlic sauce with arborio rice and fresh parsley.",
            image_url="https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=rice_dishes.id, display_order=5,
            name="Chicken and Mushroom Risotto", price=24.00,
            description="Pan-fried free-range chicken and mushroom cooked in rich creamy garlic sauce with arborio rice.",
            image_url="https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&q=70&auto=format&fit=crop"),

        # ----- Sides -----
        models.MenuItem(category_id=sides.id, display_order=1,
            name="Chicken Wings", price=12.00,
            description="10 slow-cooked juicy and crispy sweet and spicy wings.",
            image_url="https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=sides.id, display_order=2,
            name="Arancini", price=13.00,
            description="Homemade rice balls served with napolitana sauce, parmesan, and Italian glaze.", image_url=None),
        models.MenuItem(category_id=sides.id, display_order=3,
            name="Chips", price=7.00,
            description="Thinly sliced potatoes, fried until crispy and seasoned with sea salt.",
            image_url="https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=sides.id, display_order=4,
            name="Garden Salad", price=5.00,
            description="Fresh mixed greens with seasonal vegetables.",
            image_url="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=sides.id, display_order=5,
            name="Chicken Nuggets and Chips", price=10.00,
            description="Breaded chicken nuggets with chips, served with tomato sauce.", image_url=None),
        models.MenuItem(category_id=sides.id, display_order=6,
            name="Kids' Pasta", price=10.00,
            description="Pasta served with butter or tomato sauce, tailored for a child's palate.",
            image_url="https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=sides.id, display_order=7,
            name="Arborio Steamed Rice", price=8.00,
            description="Arborio rice steamed to perfection with a subtle blend of herbs.", image_url=None),
        models.MenuItem(category_id=sides.id, display_order=8,
            name="Garlic Bread", price=7.00,
            description="3 slices of crusty Italian bread with garlic butter.",
            image_url="https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=sides.id, display_order=9,
            name="Cheesy Garlic Bread", price=10.00,
            description="3 slices of crusty Italian bread with garlic butter and melted cheese.",
            image_url="https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=400&q=70&auto=format&fit=crop"),

        # ----- Burgers -----
        models.MenuItem(category_id=burgers.id, display_order=1,
            name="Soul Burger with Fries", price=20.00,
            description="Crispy buttermilk fried chicken, cheese, red onion, tomato, garlic aioli, and crispy lettuce in a brioche bun with fries.", image_url=None),
        models.MenuItem(category_id=burgers.id, display_order=2,
            name="Steak Burger with Fries", price=24.00,
            description="Homemade grilled beef, sliced red onion, sliced tomato, garlic aioli, and crispy lettuce in a brioche bun with fries.",
            image_url="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=burgers.id, display_order=3,
            name="Cheese Deluxe Burger with Chips", price=23.00,
            description="Homemade grilled beef patty, cheese, red onion, tomato, garlic aioli, and crispy lettuce in a brioche bun with fries.",
            image_url="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=burgers.id, display_order=4,
            name="Parma Burger with Fries", price=18.00,
            description="Crispy crumbed chicken, cheese, sliced red onion, tomato, garlic aioli, and crispy lettuce in a brioche bun with fries.", image_url=None),

        # ----- Grill -----
        models.MenuItem(category_id=grill.id, display_order=1,
            name="Parma Chicken", price=20.00,
            description="Crumbed chicken breast, napolitana sauce, melted mozzarella, served with chips.", image_url=None),
        models.MenuItem(category_id=grill.id, display_order=2,
            name="Chicken Steak", price=23.00,
            description="Grilled chicken breast served with creamy mash potato, chips, or salad and garlic sauce.", image_url=None),

        # ----- Pasta -----
        models.MenuItem(category_id=pasta.id, display_order=1,
            name="Beef Ragu", price=24.00,
            description="5-hour slow-cooked beef in rich napolitana sauce with fettuccine pasta, finished with parmesan and parsley.",
            image_url="https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=2,
            name="Chili Prawn Pasta", price=25.00,
            description="Pan-fried chili prawns cooked in fresh napolitana sauce with spaghetti, finished with parsley.", image_url=None),
        models.MenuItem(category_id=pasta.id, display_order=3,
            name="Arrabiata Pasta", price=20.00,
            description="Traditional Italian onion, garlic, chili flakes, parsley, basil, and parmesan with penne pasta.",
            image_url="https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=4,
            name="Pesto Penne", price=24.00,
            description="Free-range chicken and spinach cooked in basil pesto and creamy garlic sauce.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=5,
            name="Chicken and Veg Pasta", price=22.00,
            description="Pan-fried chicken, onion, capsicum, mushroom, and olives cooked in red and white sauce.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=6,
            name="Prawn Fettuccine", price=25.00,
            description="Pan-fried garlic prawns cooked in rich creamy garlic sauce with fettuccine pasta and fresh parsley.", image_url=None),
        models.MenuItem(category_id=pasta.id, display_order=7,
            name="Spaghetti Bolognaise", price=20.00,
            description="Homemade fresh bolognese sauce, parmesan cheese, parsley, and spaghetti pasta.",
            image_url="https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=8,
            name="Veggie Penne", price=20.00,
            description="Pan-fried garlic and olives cooked in rich creamy sauce with penne pasta and parmesan cheese.",
            image_url="https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=9,
            name="Carbonara Pasta", price=22.00,
            description="Pan-fried turkey ham and mushroom cooked in rich creamy garlic sauce with fettuccine, finished with parmesan and parsley.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),
        models.MenuItem(category_id=pasta.id, display_order=10,
            name="Pollo Al Funghi", price=23.00,
            description="Pan-fried free-range chicken and mushroom cooked in rich creamy garlic sauce with penne, finished with parmesan and parsley.",
            image_url="https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400&q=70&auto=format&fit=crop"),
    ])

# Dishes on the restaurant's Uber Eats menu that are not on its Google menu. Delivery prices often differ
# from dine-in prices, so these stay hidden until the owner checks them and presses "Show" in the Menu Manager.
HIDDEN_MENU = {
    "Breakfast": [
        ("Breaky Platter", 28, "Eggs you like, toast, hollandaise sauce, baked chickpeas and baked tomato."),
        ("Chef Special Lamb", 26, "Slow cooked lamb in a rich, thick masala."),
        ("Toast and Eggs", 13, None),
        ("Benedicts", 19, "Salmon, chicken or mushrooms."),
        ("Omelette", 16, "Plain, salmon, chicken or vegetarian."),
        ("Pancakes", 15, "Classic, Nutella or Biscoff."),
        ("Smashed Avocado", 20, "Feta, onion, jalapenos and tomatoes."),
        ("French Toast", 17, "Classic, Nutella or Biscoff."),
        ("Chai Paratha", 10, "Home-made fresh paratha with kadak masala chai or lassi."),
        ("Parathas", 10, "Aloo, paneer or onion."),
        ("Murgh Channa", 15, "Lahori style masala boiled eggs or kofta with fresh parathas."),
    ],
    "Lunch Burgers & Wraps": [
        ("Platter to Share", 50, "Grilled chicken, beef kebab, chicken wings, beef ribs, chips, salad and rice."),
        ("Classic Beef Burger", 12, None),
        ("Juicy Lucy Burger", 14, None),
        ("Gringo Burger", 14, None),
        ("Steak Burger", 18, "Beef rump steak, cheese, caramelised onion, lettuce and signature sauce."),
        ("The Royal Burger", 13, "Crumbed chicken, cheese, lettuce, caramelised onion, BBQ sauce and aioli."),
        ("Parma Chicken Burger", 14, "Crispy chicken parmi, cheese, nap sauce, aioli and lettuce."),
        ("Wild Chicken Burger", 14, "Marinated grilled chicken, cheese, onion, lettuce and peri peri mayo."),
        ("Shami Burger", 13, "Shami patty, fried egg, lettuce, onion and tomato sauce."),
        ("Steak Wrap", 16, "Thinly sliced beef steak, onion, lettuce, tomatoes and aioli."),
        ("Chicken Wrap", 15, "Marinated grilled chicken, onion, lettuce, cheese, tomatoes and aioli in a tortilla."),
        ("BBQ Wrap", 15, "Beef patty, fried egg, hash brown and BBQ sauce."),
        ("Vegetarian Wrap", 15, "Grilled mushrooms, capsicum, onion, baby spinach, avocado and mayonnaise."),
    ],
    "Main Dishes": [
        ("Rump Steak Special", 35, "250g rump steak with mashed potatoes and garlic sauce."),
        ("Surf and Turf", 40, "250g rump steak and prawns with garlic sauce and your choice of side."),
        ("Grilled Barramundi", 30, "250g barramundi with chips and salad."),
        ("Mandi Al Arabia", 30, "Middle Eastern style mandi rice with lamb shank, chicken and beef."),
        ("Chicken Al Fettuccini", 25, None),
        ("Prawn Pasta", 26, None),
        ("Classic Risotto", 20, None),
        ("Chicken Biryani", 20, "Served with raita and salad."),
        ("Mutton Biryani", 23, "Served with raita and salad."),
        ("Lamb Shank", 28, "Served with your choice of side."),
        ("Mughlai Mutton", 30, "Stewed shahi mutton kadahi with rice or roti."),
    ],
    "More Sides & Drinks": [
        ("Mashed Potato", 7, None),
        ("Coleslaw", 5, None),
        ("Bottle of Water", 3.5, None),
    ],
}
for order, (title, dishes) in enumerate(HIDDEN_MENU.items(), start=8):
    if not db.query(models.MenuCategory).filter(models.MenuCategory.name == title).first():
        category = models.MenuCategory(name=title, display_order=order, is_active=False)
        for position, (name, price, description) in enumerate(dishes, start=1):
            photo = "/static/photos/pancakes.webp" if name == "Pancakes" else None
            category.items.append(models.MenuItem(
                name=name, price=price, description=description, image_url=photo, display_order=position))
        db.add(category)

# Photos of the restaurant and its food, from its Google listing.
GALLERY = [
    ("restaurant-table-spread.webp", "Dishes from our kitchen"),
    ("dining-room.webp", "Our counter and dining room"),
    ("sharing-platter.webp", "A platter to share"),
    ("garlic-prawns-rice.webp", "Garlic prawns with rice"),
    ("chicken-salad.webp", "Chicken salad with avocado and egg"),
    ("pancakes.webp", "Pancakes with strawberries"),
]
if not db.query(models.GalleryImage).first():
    for position, (photo, caption) in enumerate(GALLERY, start=1):
        db.add(models.GalleryImage(image_url=f"/static/photos/{photo}", caption=caption, display_order=position))

db.commit()
db.close()
print("Seed complete.")
