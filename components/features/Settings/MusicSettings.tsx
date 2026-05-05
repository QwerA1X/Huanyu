import React, { useRef } from 'react';
import { useMusic } from '../Music/MusicProvider';
import { MusicTrack } from '../../../types';
import { parseMusicMetadata } from '../../../utils/musicMetadata';

const MusicSettings: React.FC = () => {
    const { 
        tracks, 
        addTrack, 
        removeTrack, 
        playTrack, 
        currentTrackId, 
        enabled, 
        volume, 
        playMode,
        setVolume,
        setPlayMode,
        toggleMusicFeature
    } = useMusic();

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [deletingTrackId, setDeletingTrackId] = React.useState<string | null>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Reset input
        e.target.value = '';

        try {
            const arrayBuffer = await file.arrayBuffer();

            const reader = new FileReader();
            reader.readAsDataURL(file);
            const audioDataUrl = await new Promise<string>((resolve) => {
                reader.onloadend = () => resolve(reader.result as string);
            });

            const audio = new Audio(audioDataUrl);
            await new Promise<void>((resolve) => {
                audio.onloadedmetadata = () => resolve();
            });

            const metadata = await parseMusicMetadata(arrayBuffer);
            
            // Smarter naming: ignore "Track X" patterns
            const fileName = file.name.replace(/\.[^/.]+$/, "");
            let trackName = metadata.title?.trim();
            if (!trackName || /^track\s*\d+$/i.test(trackName)) {
                trackName = fileName;
            }

            const newTrack: MusicTrack = {
                id: `track_${Date.now()}`,
                名称: trackName,
                URL: audioDataUrl,
                时长: audio.duration,
                封面URL: metadata.coverUrl,
                歌词: metadata.lyrics
            };
            
            await addTrack(newTrack);
        } catch (error) {
            console.error("上传错误:", error);
            console.error("读取音乐元数据或上传失败。");
        }
    };

    return (
        <div className="p-4 space-y-6 text-ui-text">
            {/* Feature Toggle */}
            <div className="flex items-center justify-between p-4 bg-ui-elevated/50 rounded-xl border border-ui-border">
                <div>
                    <h3 className="text-lg font-bold text-ui-accent">背景音乐功能</h3>
                    <p className="text-xs text-ui-text-muted">开启后将在主界面通过播放器控制音乐</p>
                </div>
                <button 
                    onClick={() => toggleMusicFeature(!enabled)}
                    className={`px-6 py-2 rounded-full transition-all ${enabled ? 'bg-ui-accent text-ui-text-inverse font-bold' : 'bg-ui-border-light text-ui-text-muted'}`}
                >
                    {enabled ? '已开启' : '已关闭'}
                </button>
            </div>

            {/* Volume Control */}
            <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                    <span className="text-sm font-medium">全局音量</span>
                    <span className="text-sm font-mono text-ui-accent">{volume}%</span>
                </div>
                <input 
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={(e) => setVolume(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-ui-border-light rounded-lg appearance-none cursor-pointer accent-ui-accent"
                />
            </div>

            {/* Play Mode */}
            <div className="grid grid-cols-3 gap-2">
                {(['list-loop', 'single-loop', 'random'] as const).map(mode => (
                    <button
                        key={mode}
                        onClick={() => setPlayMode(mode)}
                        className={`py-2 px-1 border rounded-lg transition-all text-sm ${playMode === mode ? 'border-ui-accent text-ui-accent bg-ui-accent/10' : 'border-ui-border text-ui-text-muted hover:border-ui-border-strong'}`}
                    >
                        {mode === 'list-loop' && '列表循环'}
                        {mode === 'single-loop' && '单曲循环'}
                        {mode === 'random' && '随机播放'}
                    </button>
                ))}
            </div>

            {/* Track List & Upload */}
            <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                    <h4 className="font-bold flex items-center gap-2">
                        <span className="w-1 h-4 bg-ui-accent rounded-full"></span>
                        已添加曲目 ({tracks.length})
                    </h4>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs bg-ui-accent/10 text-ui-accent border border-ui-accent/20 px-3 py-1.5 rounded-lg hover:bg-ui-accent/20 transition-all flex items-center gap-1"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                        添加音乐
                    </button>
                    <input 
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept="audio/*"
                        className="hidden"
                    />
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {tracks.length === 0 ? (
                        <div className="text-center py-8 bg-ui-elevated/30 rounded-xl border border-dashed border-ui-border text-ui-text-muted text-sm">
                            尚无本地曲目，请点击上方按钮添加
                        </div>
                    ) : (
                        tracks.map(track => (
                            <div 
                                key={track.id}
                                className={`flex items-center justify-between p-3 border rounded-xl transition-colors group ${currentTrackId === track.id ? 'border-ui-accent/40 bg-ui-accent/5' : 'border-ui-border hover:border-ui-border-strong bg-ui-elevated/40'}`}
                            >
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="w-10 h-10 shrink-0 bg-ui-border-light border border-ui-border-strong rounded-lg flex items-center justify-center overflow-hidden">
                                        {track.封面URL ? (
                                            <img src={track.封面URL} alt="cover" className="w-full h-full object-cover" />
                                        ) : (
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                                        )}
                                    </div>
                                    <div className="overflow-hidden cursor-pointer" onClick={() => playTrack(track.id)}>
                                        <div className={`truncate text-sm font-medium ${currentTrackId === track.id ? 'text-ui-accent' : 'text-ui-text'}`}>
                                            {track.名称}
                                        </div>
                                        <div className="text-[10px] text-ui-text-muted uppercase tracking-tighter">
                                            {track.封面URL ? '已解析封面' : '无封面信息'}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    {deletingTrackId === track.id ? (
                                        <div className="flex items-center gap-2 animate-in slide-in-from-right-2 duration-300">
                                            <button 
                                                onClick={() => {
                                                    removeTrack(track.id);
                                                    setDeletingTrackId(null);
                                                }}
                                                className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/40 px-2 py-1 rounded hover:bg-red-500/30 transition-all font-bold"
                                            >
                                                确认删除
                                            </button>
                                            <button 
                                                onClick={() => setDeletingTrackId(null)}
                                                className="text-[10px] bg-ui-border-light text-ui-text-muted px-2 py-1 rounded hover:bg-ui-border transition-all"
                                            >
                                                取消
                                            </button>
                                        </div>
                                    ) : (
                                        <button 
                                            onClick={() => setDeletingTrackId(track.id)}
                                            className="p-2 text-ui-text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default MusicSettings;
