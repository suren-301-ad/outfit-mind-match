import { TrendingUp, TrendingDown, Calendar, Shirt } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const Analytics = () => {
  const wearStats = [
    { name: 'White Cotton Shirt', wears: 12, category: 'Tops', trend: 'up' },
    { name: 'Navy Blue Jeans', wears: 8, category: 'Bottoms', trend: 'up' },
    { name: 'Black Leather Boots', wears: 6, category: 'Shoes', trend: 'down' },
    { name: 'Gray Sweater', wears: 4, category: 'Tops', trend: 'down' },
    { name: 'Brown Belt', wears: 10, category: 'Accessories', trend: 'up' }
  ];

  const monthlyStats = {
    totalOutfits: 28,
    uniqueItems: 18,
    favoriteStyle: 'Old Money',
    mostWornCategory: 'Tops'
  };

  const unwornItems = [
    { name: 'Red Silk Scarf', category: 'Accessories', daysUnworn: 45 },
    { name: 'Green Cardigan', category: 'Tops', daysUnworn: 32 },
    { name: 'Blue Sneakers', category: 'Shoes', daysUnworn: 28 }
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 sm:p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Wardrobe Analytics</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Insights into your fashion patterns and wardrobe usage</p>
          </div>

          {/* Overview Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <Card className="neomorphic-card p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Outfits</p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground">{monthlyStats.totalOutfits}</p>
                  <p className="text-xs text-muted-foreground">This month</p>
                </div>
                <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
            </Card>

            <Card className="neomorphic-card p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Items Used</p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground">{monthlyStats.uniqueItems}</p>
                  <p className="text-xs text-muted-foreground">Unique pieces</p>
                </div>
                <Shirt className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
            </Card>

            <Card className="neomorphic-card p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Favorite Style</p>
                  <p className="text-base sm:text-lg font-bold text-foreground">{monthlyStats.favoriteStyle}</p>
                  <p className="text-xs text-muted-foreground">Most worn</p>
                </div>
                <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
            </Card>

            <Card className="neomorphic-card p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Top Category</p>
                  <p className="text-base sm:text-lg font-bold text-foreground">{monthlyStats.mostWornCategory}</p>
                  <p className="text-xs text-muted-foreground">Most used</p>
                </div>
                <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
              </div>
            </Card>
          </div>

          {/* Most Worn Items */}
          <Card className="neomorphic-card p-4 sm:p-6 mb-6 sm:mb-8">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6">Most Worn Items</h2>
            <div className="space-y-3 sm:space-y-4">
              {wearStats.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 sm:p-4 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-surface rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-muted-foreground">#{index + 1}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-foreground text-sm sm:text-base truncate">{item.name}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">{item.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                    <span className="text-base sm:text-lg font-bold text-foreground">{item.wears}</span>
                    <span className="text-xs sm:text-sm text-muted-foreground hidden sm:inline">wears</span>
                    {item.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-green-500" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Unworn Items Alert */}
          <Card className="neomorphic-card p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6">Items Needing Attention</h2>
            <div className="space-y-3 sm:space-y-4">
              {unwornItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 sm:p-4 bg-accent/10 rounded-lg border border-accent/20">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-surface rounded-lg flex-shrink-0"></div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-foreground text-sm sm:text-base truncate">{item.name}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">{item.category}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30 text-xs">
                      {item.daysUnworn} days unworn
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Analytics;