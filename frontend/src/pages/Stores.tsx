import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Star, Heart, ExternalLink, Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const Stores = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const categories = ['All', 'Favourites', 'Clothing', 'Shoes', 'Accessories', 'Vintage', 'Luxury'];

  const stores = [
    {
      id: 1,
      name: "Zara",
      category: "Clothing",
      rating: 4.5,
      distance: "0.3 miles",
      image: "https://www.logo.wine/a/logo/Zara_(retailer)/Zara_(retailer)-Logo.wine.svg",
      website: "https://www.zara.com/",
      items: [
        { name: "Black T-shirt", price: "$15", image: "https://static.zara.net/assets/public/b6ec/6f07/64d44ed29187/664641d79105/03253320800-000-e1/03253320800-000-e1.jpg?ts=1744043155452&w=750" },
        { name: "Denim Jacket", price: "$110", image: "https://static.zara.net/assets/public/7a1f/28c2/0fa840ff9a64/9274a9673f6e/04806608400-e1/04806608400-e1.jpg?ts=1740038515675&w=1024" },
        { name: "Grey Hoodie", price: "$75", image: "https://static.zara.net/assets/public/5f99/0231/d3814b679341/3283b69fc286/00761370803-000-e1/00761370803-000-e1.jpg?ts=1754985839053&w=750 " }
      ]
    },
    {
      id: 2,
      name: "Ralph Lauren Polo",
      category: "Classical",
      rating: 4.7,
      distance: "0.5 miles",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCsfT7RL9fjl5htU6wQkIA4RafgYGJy1kcfw&s",
      website: "https://www.ralphlauren.com/",
      items: [
        { name: "Black Polo Shirt", price: "$197", image: "https://dtcralphlauren.scene7.com/is/image/PoloGSI/s7-1344711_lifestyle?$rl_4x5_pdp$" },
        { name: "Chino Trousers", price: "$250", image: "https://dtcralphlauren.scene7.com/is/image/PoloGSI/s7-1378797_lifestyle?$rl_4x5_pdp$" },
        { name: "Oxford Shirt", price: "$211", image: "https://dtcralphlauren.scene7.com/is/image/PoloGSI/s7-AI710P06688002_lifestyle?$rl_4x5_pdp$" }
      ]
    },
    {
      id: 3,
      name: "Nike",
      category: "Shoes",
      rating: 4.3,
      distance: "0.7 miles",
      image: "https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_NIKE.svg",
      website: "https://www.nike.com/",
      items: [
        { name: "Air Force 1", price: "$115", image: "https://static.nike.com/a/images/c_limit,w_592,f_auto/t_product_v1/4f37fca8-6bce-43e7-ad07-f57ae3c13142/AIR+FORCE+1+%2707.png" },
        { name: "SB Malor", price: "$52", image: "https://static.nike.com/a/images/c_limit,w_592,f_auto/t_product_v1/cf06f428-ac43-4088-bff0-9fed72784560/NIKE+SB+MALOR.png" },
        { name: "Field General", price: "$85", image: "https://static.nike.com/a/images/c_limit,w_592,f_auto/t_product_v1/8c131bd2-a6ba-4772-aeb5-35f914491971/WMNS+NIKE+FIELD+GENERAL.png" }
      ]
    },
    {
      id: 4,
      name: "Loro Piana",
      category: "Luxury",
      rating: 4.8,
      distance: "1.2 miles",
      image: "https://logos-world.net/wp-content/uploads/2024/07/Loro-Piana-Logo.jpg",
      website: "https://www.loropiana.com/",
      items: [
        { name: "Polo Shirt", price: "$800", image: "https://media.loropiana.com/PRODUCTS/HYBRIS/FAO/FAO9899/M0WB/FR/8A430813-CA9D-44D7-92E2-C1E96B54F185_FAO9899_M0WB_MEDIUM.jpg?sw=620&sh=868" },
        { name: "Sottile Polo Shirt", price: "$1250", image: "https://media.loropiana.com/PRODUCTS/HYBRIS/FAO/FAO5066/W000/FR/C7EC5121-155A-4F71-965E-28DECE1CC4FE_FAO5066_W000_MEDIUM.jpg?sw=560&sh=783" },
        { name: "Tori Polo Shirt", price: "$125", image: "https://media.loropiana.com/PRODUCTS/HYBRIS/FAN/FAN8887/J2BK/FR/A7F76662-476F-4C1A-A099-24E48D8F53EC_FAN8887_J2BK_SMALL.jpg?sw=290&sh=406" }
      ]
    }
  ];

  const handleLikeItem = (storeId: number, itemName: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to save your favorite items.",
      });
      navigate('/signin', { state: { from: { pathname: '/stores' } } });
      return;
    }

    const itemId = `${storeId}-${itemName}`;
    const newLikedItems = new Set(likedItems);
    
    if (likedItems.has(itemId)) {
      newLikedItems.delete(itemId);
      toast({
        title: "Removed from favorites",
        description: `${itemName} has been removed from your favorites.`,
      });
    } else {
      newLikedItems.add(itemId);
      toast({
        title: "Added to favorites",
        description: `${itemName} has been added to your favorites.`,
      });
    }
    
    setLikedItems(newLikedItems);
  };

  const filteredStores = stores.filter(store => {
    const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         store.items.some(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    let matchesCategory = true;
    if (selectedCategory === 'Favourites') {
      // Show stores that have at least one liked item
      matchesCategory = store.items.some(item => likedItems.has(`${store.id}-${item.name}`));
    } else if (selectedCategory !== 'All') {
      matchesCategory = store.category === selectedCategory;
    }
    
    return matchesSearch && matchesCategory;
  }).map(store => {
    // If favourites is selected, only show liked items within each store
    if (selectedCategory === 'Favourites') {
      return {
        ...store,
        items: store.items.filter(item => likedItems.has(`${store.id}-${item.name}`))
      };
    }
    return store;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Local Stores</h1>
            <p className="text-muted-foreground text-sm md:text-base">Discover fashion items from stores near you</p>
          </div>

          {/* Search and Filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search stores or items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 neomorphic-input"
                />
              </div>
              <Button variant="outline" className="neomorphic-button">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                  className="neomorphic-button text-xs"
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>

          {/* Stores Grid */}
          <div className="space-y-6">
            {filteredStores.map((store) => (
              <Card key={store.id} className="neomorphic-card p-4 md:p-6">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Store Info */}
                  <div className="lg:w-1/3">
                    <img
                      src={store.image}
                      alt={store.name}
                      className="w-full h-48 lg:h-32 object-cover rounded-lg mb-4"
                    />
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">{store.name}</h3>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary">{store.category}</Badge>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm text-muted-foreground">{store.rating}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        {store.distance}
                      </div>
                    </div>
                  </div>

                  {/* Store Items */}
                  <div className="lg:w-2/3">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-foreground">Featured Items</h4>
                      <a 
                        href={store.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="sm" className="text-primary">
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Visit Store
                        </Button>
                      </a>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {store.items.map((item, index) => {
                        const itemId = `${store.id}-${item.name}`;
                        const isLiked = likedItems.has(itemId);
                        
                        return (
                          <div key={index} className="group cursor-pointer">
                            <div className="relative">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-32 object-cover rounded-lg group-hover:scale-105 transition-transform duration-200"
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                className="absolute top-2 right-2 p-1 bg-white/80 hover:bg-white"
                                onClick={() => handleLikeItem(store.id, item.name)}
                              >
                                <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
                              </Button>
                            </div>
                            <div className="mt-2">
                              <p className="text-sm font-medium text-foreground">{item.name}</p>
                              <p className="text-sm text-primary font-semibold">{item.price}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {filteredStores.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No stores found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Stores;