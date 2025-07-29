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
      name: "Trendy Boutique",
      category: "Clothing",
      rating: 4.5,
      distance: "0.3 miles",
      image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=300&fit=crop",
      items: [
        { name: "Summer Dress", price: "$89", image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=200&h=200&fit=crop" },
        { name: "Denim Jacket", price: "$120", image: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=200&h=200&fit=crop" },
        { name: "Silk Blouse", price: "$95", image: "https://images.unsplash.com/photo-1564257577154-75fd5ac9c8da?w=200&h=200&fit=crop" }
      ]
    },
    {
      id: 2,
      name: "Vintage Vibes",
      category: "Vintage",
      rating: 4.7,
      distance: "0.5 miles",
      image: "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=400&h=300&fit=crop",
      items: [
        { name: "90s Windbreaker", price: "$65", image: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=200&h=200&fit=crop" },
        { name: "Vintage Band Tee", price: "$45", image: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=200&h=200&fit=crop" },
        { name: "High-waist Jeans", price: "$78", image: "https://images.unsplash.com/photo-1582418702059-97ebafb35d09?w=200&h=200&fit=crop" }
      ]
    },
    {
      id: 3,
      name: "Sneaker Palace",
      category: "Shoes",
      rating: 4.3,
      distance: "0.7 miles",
      image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400&h=300&fit=crop",
      items: [
        { name: "Air Force 1", price: "$110", image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=200&h=200&fit=crop" },
        { name: "Jordan Retro", price: "$180", image: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=200&h=200&fit=crop" },
        { name: "Stan Smiths", price: "$85", image: "https://images.unsplash.com/photo-1465453869711-7e174808ace9?w=200&h=200&fit=crop" }
      ]
    },
    {
      id: 4,
      name: "Lux Fashion House",
      category: "Luxury",
      rating: 4.8,
      distance: "1.2 miles",
      image: "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=400&h=300&fit=crop",
      items: [
        { name: "Designer Handbag", price: "$450", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop" },
        { name: "Silk Scarf", price: "$120", image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=200&h=200&fit=crop" },
        { name: "Gold Watch", price: "$890", image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=200&h=200&fit=crop" }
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
                      <Button variant="ghost" size="sm" className="text-primary">
                        <ExternalLink className="w-4 h-4 mr-1" />
                        Visit Store
                      </Button>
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