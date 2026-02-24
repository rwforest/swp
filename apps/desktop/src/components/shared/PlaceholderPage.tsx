import React from 'react';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
    title: string;
    description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps): React.ReactElement {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                <p className="text-muted-foreground">{description}</p>
            </div>
            <Card>
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                        <Construction className="h-8 w-8 text-primary" />
                    </div>
                    <CardTitle className="mb-2">Coming Soon</CardTitle>
                    <p className="text-sm text-muted-foreground max-w-md">
                        This module is under development. Check back soon for updates!
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
