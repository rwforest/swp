import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Download, Upload, HardDrive, CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react';

export function BackupPage(): React.ReactElement {
    const [status, setStatus] = useState<'idle' | 'backing_up' | 'restoring' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleBackup = async () => {
        setStatus('backing_up');
        setMessage('');
        try {
            const result = await window.api.backup.create();
            setStatus('success');
            setMessage(`Backup saved to: ${result as string}`);
        } catch (err) {
            setStatus('error');
            setMessage(err instanceof Error ? err.message : 'Backup failed');
        }
    };

    const handleRestore = async () => {
        setStatus('restoring');
        setMessage('');
        try {
            const result = await window.api.backup.restore();
            if (result) {
                setStatus('success');
                setMessage('Database restored successfully! Restart the app to see changes.');
            } else {
                setStatus('idle');
                setMessage('Restore cancelled');
            }
        } catch (err) {
            setStatus('error');
            setMessage(err instanceof Error ? err.message : 'Restore failed');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Backup & Restore</h1>
                <p className="text-muted-foreground">Create and restore database backups</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Backup Card */}
                <Card className="group hover:shadow-md transition-all">
                    <CardHeader>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 mb-2">
                            <Download className="h-6 w-6 text-emerald-500" />
                        </div>
                        <CardTitle>Create Backup</CardTitle>
                        <CardDescription>
                            Export your entire database as a backup file. Keep your data safe with regular backups.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button className="w-full" onClick={handleBackup}
                            disabled={status === 'backing_up' || status === 'restoring'}>
                            {status === 'backing_up' ? (
                                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating backup...</>
                            ) : (
                                <><HardDrive className="h-4 w-4 mr-2" /> Backup Database</>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                {/* Restore Card */}
                <Card className="group hover:shadow-md transition-all">
                    <CardHeader>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 mb-2">
                            <Upload className="h-6 w-6 text-blue-500" />
                        </div>
                        <CardTitle>Restore Backup</CardTitle>
                        <CardDescription>
                            Restore your database from a previously created backup file. This will overwrite current data.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button variant="outline" className="w-full" onClick={handleRestore}
                            disabled={status === 'backing_up' || status === 'restoring'}>
                            {status === 'restoring' ? (
                                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Restoring...</>
                            ) : (
                                <><Upload className="h-4 w-4 mr-2" /> Restore from File</>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            </div>

            {/* Status Message */}
            {message && (
                <Card className={status === 'success' ? 'border-emerald-500/30' : status === 'error' ? 'border-destructive/30' : ''}>
                    <CardContent className="flex items-center gap-3 p-4">
                        {status === 'success' ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                        ) : status === 'error' ? (
                            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
                        ) : null}
                        <p className="text-sm">{message}</p>
                    </CardContent>
                </Card>
            )}

            {/* Info */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Backup Tips</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                    <p>• Create regular backups to prevent data loss</p>
                    <p>• Store backup files in a separate location (external drive, cloud)</p>
                    <p>• Restoring will replace ALL current data with the backup</p>
                    <p>• The backup includes all business data, invoices, and settings</p>
                </CardContent>
            </Card>
        </div>
    );
}
