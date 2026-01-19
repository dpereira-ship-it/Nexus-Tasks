
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Settings, 
  ChevronRight, 
  Layout, 
  CheckSquare, 
  Users, 
  Sparkles, 
  MoreHorizontal,
  LogOut,
  Calendar,
  MessageSquare,
  Hash,
  Star,
  Zap,
  User as UserIcon,
  Bell,
  X,
  CheckCircle2,
  Info,
  Mail,
  UserPlus,
  FolderPlus,
  Trash2,
  Clock,
  Flag,
  Paperclip,
  FileText,
  Image as ImageIcon,
  Download,
  File,
  GripVertical,
  MapPin,
  Filter,
  RefreshCw,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { Task, Project, User, Status, Priority, Notification, NotificationType, Attachment } from './types';
import { generateTaskBreakdown, enrichSyncedTasks } from './services/geminiService';

// --- Constants ---

const COWORKERS: User[] = [
  { id: '2', name: 'Sarah Chen', email: 'sarah.c@nexus.ai', avatar: 'https://i.pravatar.cc/150?u=sarah' },
  { id: '3', name: 'Marcus Miller', email: 'marcus.m@nexus.ai', avatar: 'https://i.pravatar.cc/150?u=marcus' },
  { id: '4', name: 'Elena Rodriguez', email: 'elena.r@nexus.ai', avatar: 'https://i.pravatar.cc/150?u=elena' },
];

const EMOJI_SUGGESTIONS = ['🚀', '🛠️', '🎨', '📈', '✨', '🌍', '📝', '💡', '🔥', '💎'];

// --- Components ---

interface SidebarItemProps {
  icon: any;
  label: string;
  active?: boolean;
  onClick?: () => void;
  trailing?: React.ReactNode;
  badge?: number | string;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick, 
  trailing,
  badge
}) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between px-3 py-1.5 text-sm transition-colors rounded-md group relative ${
      active ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-600 hover:bg-gray-50'
    }`}
  >
    <div className="flex items-center gap-2 max-w-[80%]">
      <Icon size={16} className={active ? 'text-blue-600' : 'text-gray-400'} />
      <span className="truncate">{label}</span>
      {typeof badge === 'number' && badge > 0 && badge < 1 ? (
        <span className="absolute left-6 top-1.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
        </span>
      ) : null}
    </div>
    {badge !== undefined && typeof badge !== 'boolean' && (
      <span className="text-[10px] text-gray-400 font-bold px-1.5 bg-gray-50 rounded group-hover:bg-white">{badge}</span>
    )}
    {trailing && !badge && <div className="text-gray-400 group-hover:text-gray-600">{trailing}</div>}
  </button>
);

interface TaskCardProps {
  task: Task;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onAssign: (taskId: string, user: User) => void;
  onSelect: (taskId: string) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onUpdate, onAssign, onSelect }) => {
  const [showAssignMenu, setShowAssignMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const assignee = COWORKERS.find(c => c.id === task.assigneeId);

  const getPriorityColor = (p: Priority) => {
    switch(p) {
      case 'Urgent': return 'bg-red-50 text-red-600 border-red-200';
      case 'High': return 'bg-orange-50 text-orange-600 border-orange-200';
      case 'Medium': return 'bg-blue-50 text-blue-600 border-blue-200';
      default: return 'bg-gray-50 text-gray-600 border-gray-200';
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', task.id);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => setIsDragging(true), 0);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  return (
    <div 
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onSelect(task.id)}
      className={`bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing group relative ${isDragging ? 'opacity-30 scale-95 shadow-none ring-2 ring-blue-100' : ''}`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GripVertical size={12} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${getPriorityColor(task.priority)}`}>
            {task.priority}
          </span>
          {task.source === 'google_tasks' && (
            <div className="bg-blue-50 text-blue-600 p-0.5 rounded" title="Synced from Google Tasks">
              <RefreshCw size={10} />
            </div>
          )}
        </div>
        <button className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal size={14} />
        </button>
      </div>
      <h4 className="text-sm font-semibold text-gray-800 mb-1 line-clamp-2">{task.title}</h4>
      <p className="text-xs text-gray-500 mb-2 line-clamp-2">{task.description}</p>

      {task.location && (
        <div className="flex items-center gap-1 text-[10px] text-gray-400 mb-3 bg-gray-50 self-start px-1.5 py-0.5 rounded truncate max-w-full">
          <MapPin size={10} />
          <span className="truncate">{task.location}</span>
        </div>
      )}
      
      <div className="flex items-center justify-between pt-2 border-t border-gray-50">
        <div className="flex items-center gap-2">
          {assignee ? (
            <div className="flex items-center gap-1.5">
              <img src={assignee.avatar} className="w-5 h-5 rounded-full border border-gray-100" alt={assignee.name} title={`Assigned to ${assignee.name}`} />
              <span className="text-[10px] text-gray-400 font-medium truncate max-w-[60px]">{assignee.name.split(' ')[0]}</span>
            </div>
          ) : (
            <button 
              onClick={(e) => { e.stopPropagation(); setShowAssignMenu(!showAssignMenu); }}
              className="w-5 h-5 rounded-full bg-gray-50 border border-gray-200 border-dashed flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-colors"
              title="Assign to someone"
            >
              <UserPlus size={10} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-gray-400">
           {task.dueDate && (
             <div className="flex items-center gap-1 text-[10px]">
               <Calendar size={10} />
               <span>{new Date(task.dueDate).toLocaleDateString()}</span>
             </div>
           )}
           {task.attachments && task.attachments.length > 0 && (
             <div className="flex items-center gap-1 text-[10px]">
               <Paperclip size={10} />
               <span>{task.attachments.length}</span>
             </div>
           )}
           <MessageSquare size={12} />
        </div>
      </div>

      {showAssignMenu && (
        <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-30 p-1 overflow-hidden animate-in fade-in zoom-in-95 duration-100" onClick={e => e.stopPropagation()}>
          <div className="px-2 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Assign to...</div>
          {COWORKERS.map(user => (
            <button 
              key={user.id} 
              onClick={() => { onAssign(task.id, user); setShowAssignMenu(false); }}
              className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-50 rounded text-xs text-gray-700"
            >
              <img src={user.avatar} className="w-5 h-5 rounded-full" alt="" />
              <span className="flex-1 text-left">{user.name}</span>
            </button>
          ))}
          <div className="border-t border-gray-100 mt-1 pt-1">
             <button onClick={() => setShowAssignMenu(false)} className="w-full text-center py-1 text-[10px] text-gray-400 hover:text-gray-600">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

interface KanbanColumnProps {
  status: Status;
  tasks: Task[];
  onAddTask: (status: Status) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onAssignTask: (taskId: string, user: User) => void;
  onSelectTask: (taskId: string) => void;
  onTaskDrop: (taskId: string, newStatus: Status) => void;
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({ status, tasks, onAddTask, onUpdateTask, onAssignTask, onSelectTask, onTaskDrop }) => {
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isOver) setIsOver(true);
  };

  const handleDragLeave = () => {
    setIsOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOver(false);
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      onTaskDrop(taskId, status);
    }
  };

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex-1 min-w-[280px] h-full flex flex-col gap-4 p-2 rounded-xl transition-colors ${isOver ? 'bg-blue-50/40 ring-2 ring-blue-100 ring-inset' : ''}`}
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${
            status === 'To Do' ? 'bg-gray-300' :
            status === 'In Progress' ? 'bg-blue-400' :
            status === 'Review' ? 'bg-orange-400' : 'bg-green-400'
          }`} />
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-tight">{status}</h3>
          <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{tasks.length}</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-gray-100 rounded text-gray-400">
            <MoreHorizontal size={14} />
          </button>
          <button onClick={() => onAddTask(status)} className="p-1 hover:bg-gray-100 rounded text-gray-400">
            <Plus size={14} />
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-3 overflow-y-auto pb-8 min-h-[200px]">
        {tasks.map(task => (
          <TaskCard 
            key={task.id} 
            task={task} 
            onUpdate={onUpdateTask} 
            onAssign={onAssignTask} 
            onSelect={onSelectTask}
          />
        ))}
        <button 
          onClick={() => onAddTask(status)}
          className="w-full py-2 border border-dashed border-gray-200 rounded-lg text-gray-400 text-xs font-medium hover:bg-gray-50 hover:border-gray-300 transition-colors flex items-center justify-center gap-1"
        >
          <Plus size={14} /> New Task
        </button>
      </div>
    </div>
  );
};

const GoogleLogin = ({ onLogin }: { onLogin: (user: User) => void }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
      <div className="max-w-md w-full p-8 bg-white rounded-2xl shadow-xl border border-gray-100 text-center">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
          <CheckSquare className="text-white" size={32} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Nexus</h1>
        <p className="text-gray-500 mb-8">Unified tasks, projects, and collaboration powered by intelligence.</p>
        
        <button 
          onClick={() => onLogin({
            id: '1',
            name: 'Alex Johnson',
            email: 'alex.j@nexus.ai',
            avatar: 'https://i.pravatar.cc/150?u=alex'
          })}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-all active:scale-[0.98]"
        >
          <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" className="w-5 h-5" alt="Google" />
          Continue with Google
        </button>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([
    { id: 'p1', name: 'Product Launch', icon: '🚀', description: 'Q3 Marketing launch strategy', members: ['1', '2', '3'] },
    { id: 'p2', name: 'Engineering Roadmap', icon: '🛠️', description: 'Tech debt and feature development', members: ['1', '4'] },
    { id: 'p3', name: 'Design System', icon: '🎨', description: 'Updating brand assets', members: ['1', '2'] },
  ]);
  const [activeProjectId, setActiveProjectId] = useState<string>('p1');
  const [locationFilter, setLocationFilter] = useState<string | null>(null);
  
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't1', projectId: 'p1', title: 'Define value proposition', description: 'Synthesize user feedback into a core pitch', status: 'To Do', priority: 'High', createdAt: new Date().toISOString(), location: 'San Francisco Office', attachments: [] },
    { id: 't2', projectId: 'p1', title: 'Beta feedback review', description: 'Consolidate input from first 50 testers', status: 'In Progress', priority: 'Urgent', createdAt: new Date().toISOString(), assigneeId: '2', location: 'Remote', attachments: [] },
    { id: 't3', projectId: 'p1', title: 'Social media assets', description: 'Banners for Twitter and LinkedIn', status: 'Done', priority: 'Medium', createdAt: new Date().toISOString(), attachments: [] },
  ]);
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showUpdates, setShowUpdates] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'ai' | 'email' } | null>(null);

  // Sync State
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [stagedTasks, setStagedTasks] = useState<any[]>([]);

  // Project Creation State
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [newProjectData, setNewProjectData] = useState({ name: '', icon: '🚀', description: '' });

  // Task Selection State
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask = useMemo(() => tasks.find(t => t.id === selectedTaskId), [tasks, selectedTaskId]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derived Filter Data
  const uniqueLocations = useMemo(() => {
    const projectTasks = tasks.filter(t => t.projectId === activeProjectId);
    const locations = new Set<string>();
    projectTasks.forEach(t => {
      if (t.location) locations.add(t.location);
    });
    return Array.from(locations).sort();
  }, [tasks, activeProjectId]);

  const getLocationCount = (location: string | null) => {
    const projectTasks = tasks.filter(t => t.projectId === activeProjectId);
    if (location === null) return projectTasks.length;
    return projectTasks.filter(t => t.location === location).length;
  };

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const addNotification = useCallback((type: NotificationType, title: string, message: string) => {
    const newNotif: Notification = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      title,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      userAvatar: currentUser?.avatar
    };
    setNotifications(prev => [newNotif, ...prev]);
    
    setToast({ 
      message: title, 
      type: type === 'ai_generated' ? 'ai' : 
            type === 'status_change' ? 'email' :
            type === 'task_created' ? 'success' : 'info' 
    });
    setTimeout(() => setToast(null), 3500);
  }, [currentUser]);

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('nexus_user');
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('nexus_user', JSON.stringify(user));
    addNotification('info', 'Welcome back!', `Signed in as ${user.name}`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('nexus_user');
  };

  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0];
  
  const projectTasks = useMemo(() => {
    let filtered = tasks.filter(t => t.projectId === activeProjectId);
    if (locationFilter) {
      filtered = filtered.filter(t => t.location === locationFilter);
    }
    return filtered;
  }, [tasks, activeProjectId, locationFilter]);

  const addTask = (status: Status) => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      projectId: activeProjectId,
      title: 'New Task',
      description: 'Add a description...',
      status: status,
      priority: 'Medium',
      createdAt: new Date().toISOString(),
      location: locationFilter || undefined,
      attachments: []
    };
    setTasks(prev => [...prev, newTask]);
    addNotification('task_created', 'Task Created', `A new task was added to ${activeProject.name}`);
    setSelectedTaskId(newTask.id);
  };

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  const handleTaskDrop = useCallback((taskId: string, newStatus: Status) => {
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      updateTask(taskId, { status: newStatus });
      addNotification('info', 'Task Moved', `Moved "${task.title}" to ${newStatus}`);
    }
  }, [tasks, updateTask, addNotification]);

  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    setSelectedTaskId(null);
    addNotification('info', 'Task Deleted', 'The task has been removed from the project.');
  }, [addNotification]);

  const handleAssignTask = useCallback((taskId: string, user: User) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, assigneeId: user.id } : t));
    addNotification('status_change', 'Email Dispatched', `Notification sent to ${user.email} regarding "${task.title}"`);
  }, [tasks, addNotification]);

  const handleSyncWithGoogle = async () => {
    if (!isGoogleConnected) {
      setIsSyncing(true);
      setTimeout(() => {
        setIsGoogleConnected(true);
        setIsSyncing(false);
        addNotification('info', 'Connected', 'Nexus is now linked with Google Tasks.');
      }, 1500);
      return;
    }

    setIsSyncing(true);
    // Simulated fetch from Google Tasks API
    const rawGoogleTasks = [
      "Finalize Q4 report for London branch",
      "Meeting with engineering team at SF Office",
      "Call Marcus Miller about the prototype",
      "Update design system documentation",
      "Buy office supplies for SF",
      "Review Sarah's code changes"
    ];

    const enriched = await enrichSyncedTasks(
      rawGoogleTasks, 
      projects.map(p => ({id: p.id, name: p.name})),
      uniqueLocations
    );

    setStagedTasks(enriched);
    setIsSyncing(false);
  };

  const handleImportTasks = () => {
    const newTasks: Task[] = stagedTasks.map(s => ({
      id: Math.random().toString(36).substr(2, 9),
      projectId: s.projectId,
      title: s.title,
      description: s.description,
      status: 'To Do',
      priority: s.priority,
      location: s.location,
      createdAt: new Date().toISOString(),
      source: 'google_tasks',
      attachments: []
    }));

    setTasks(prev => [...prev, ...newTasks]);
    setStagedTasks([]);
    setIsSyncModalOpen(false);
    addNotification('ai_generated', 'Tasks Imported', `Successfully synced ${newTasks.length} tasks from Google.`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedTaskId || !e.target.files) return;
    const file = e.target.files[0];
    if (!file) return;

    const newAttachment: Attachment = {
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type,
      size: `${(file.size / 1024).toFixed(1)} KB`,
      createdAt: new Date().toISOString()
    };

    const updatedAttachments = [...(selectedTask?.attachments || []), newAttachment];
    updateTask(selectedTaskId, { attachments: updatedAttachments });
    addNotification('info', 'File Uploaded', `"${file.name}" has been attached to the task.`);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (attachmentId: string) => {
    if (!selectedTaskId || !selectedTask) return;
    const updatedAttachments = (selectedTask.attachments || []).filter(a => a.id !== attachmentId);
    updateTask(selectedTaskId, { attachments: updatedAttachments });
    addNotification('info', 'Attachment Removed', 'The file has been detached.');
  };

  const handleCreateProject = () => {
    if (!newProjectData.name.trim()) return;
    const newProj: Project = {
      id: `p-${Math.random().toString(36).substr(2, 9)}`,
      name: newProjectData.name,
      icon: newProjectData.icon,
      description: newProjectData.description,
      members: [currentUser?.id || '1']
    };
    setProjects(prev => [...prev, newProj]);
    setActiveProjectId(newProj.id);
    setLocationFilter(null);
    setIsCreateProjectOpen(false);
    setNewProjectData({ name: '', icon: '🚀', description: '' });
    addNotification('info', 'Project Created', `Started new project: ${newProj.name}`);
  };

  const handleAiSuggestions = async () => {
    setIsAiLoading(true);
    const suggestions = await generateTaskBreakdown(activeProject.name, activeProject.description);
    if (suggestions.length > 0) {
      const newTasks: Task[] = suggestions.map((s: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        projectId: activeProjectId,
        title: s.title,
        description: s.description,
        status: 'To Do' as Status,
        priority: s.priority as Priority,
        createdAt: new Date().toISOString(),
        location: locationFilter || undefined,
        attachments: []
      }));
      setTasks(prev => [...prev, ...newTasks]);
      addNotification('ai_generated', 'AI Workflow Generated', `Created ${newTasks.length} tasks via intelligence.`);
    }
    setIsAiLoading(false);
  };

  const markNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setShowUpdates(!showUpdates);
  };

  if (!currentUser) {
    return <GoogleLogin onLogin={handleLogin} />;
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <ImageIcon size={14} className="text-blue-500" />;
    if (type.includes('pdf') || type.includes('text')) return <FileText size={14} className="text-orange-500" />;
    return <File size={14} className="text-gray-500" />;
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      {/* Sidebar */}
      <aside className="w-64 bg-[#fbfbfa] border-r border-gray-200 flex flex-col select-none">
        <div className="p-4">
          <div className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors mb-4">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-xs">A</div>
            <span className="text-sm font-semibold truncate flex-1">Alex's Workspace</span>
            <ChevronRight size={14} className="text-gray-400 rotate-90" />
          </div>

          <div className="space-y-0.5">
            <SidebarItem icon={Search} label="Search" onClick={() => setShowSearch(true)} trailing={<span className="text-[10px] border px-1 rounded">⌘K</span>} />
            <SidebarItem icon={Zap} label="Updates" onClick={markNotificationsAsRead} badge={unreadCount > 0 ? unreadCount : undefined} active={showUpdates} />
            <SidebarItem icon={RefreshCw} label="Sync Google Tasks" onClick={() => setIsSyncModalOpen(true)} active={isSyncModalOpen} />
            <SidebarItem icon={Settings} label="Settings" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="mb-6">
            <h4 className="px-2 mb-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Projects</h4>
            <div className="space-y-0.5">
              {projects.map(p => (
                <button key={p.id} onClick={() => { setActiveProjectId(p.id); setLocationFilter(null); }} className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm transition-colors rounded-md ${activeProjectId === p.id ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                  <span className="text-base">{p.icon}</span>
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
              <button onClick={() => setIsCreateProjectOpen(true)} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-gray-400 hover:bg-gray-50 rounded-md transition-colors font-medium mt-1">
                <Plus size={16} /> Add a project
              </button>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="px-2 mb-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Locations</h4>
            <div className="space-y-0.5">
              <SidebarItem icon={MapPin} label="All Locations" active={locationFilter === null} onClick={() => setLocationFilter(null)} badge={getLocationCount(null)} />
              {uniqueLocations.map(loc => (
                <SidebarItem key={loc} icon={MapPin} label={loc} active={locationFilter === loc} onClick={() => setLocationFilter(loc)} badge={getLocationCount(loc)} />
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-200">
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors">
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full bg-white relative overflow-hidden">
        <header className="h-14 border-b border-gray-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <span className="text-xl font-bold flex items-center gap-2">
              <span className="text-2xl">{activeProject.icon}</span>
              {activeProject.name}
            </span>
            {locationFilter && (
              <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold animate-in fade-in slide-in-from-left-2">
                <MapPin size={12} />
                {locationFilter}
                <button onClick={() => setLocationFilter(null)} className="hover:bg-blue-100 rounded p-0.5"><X size={10} /></button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button disabled={isAiLoading} onClick={handleAiSuggestions} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${isAiLoading ? 'bg-purple-50 text-purple-400 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 hover:from-indigo-100 hover:to-purple-100 border border-indigo-100 shadow-sm'}`}>
              <Sparkles size={16} className={isAiLoading ? 'animate-pulse' : ''} />
              {isAiLoading ? 'Analyzing...' : 'AI Suggest Tasks'}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 bg-[#fafafa]">
          <div className="flex gap-6 h-full min-w-max">
            {(['To Do', 'In Progress', 'Review', 'Done'] as Status[]).map(status => (
              <KanbanColumn key={status} status={status} tasks={projectTasks.filter(t => t.status === status)} onAddTask={addTask} onUpdateTask={updateTask} onAssignTask={handleAssignTask} onSelectTask={setSelectedTaskId} onTaskDrop={handleTaskDrop} />
            ))}
          </div>
        </div>

        {/* Task Detail Panel */}
        {selectedTask && (
          <>
            <div className="fixed inset-0 bg-black/10 backdrop-blur-[1px] z-40" onClick={() => setSelectedTaskId(null)} />
            <div className="fixed top-0 right-0 w-[480px] h-full bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
               <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-400">
                  <Layout size={16} />
                  <span className="text-xs font-medium uppercase tracking-wider">{activeProject.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => deleteTask(selectedTask.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
                  <button onClick={() => setSelectedTaskId(null)} className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"><X size={20} /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-8">
                <input className="w-full text-3xl font-bold text-gray-900 placeholder-gray-200 outline-none border-none mb-8 bg-transparent" value={selectedTask.title} onChange={e => updateTask(selectedTask.id, { title: e.target.value })} />
                <div className="space-y-6">
                  <div className="flex items-center"><div className="w-32 text-gray-400 text-sm">Status</div><select className="text-sm bg-gray-50 px-2 py-1 rounded" value={selectedTask.status} onChange={e => updateTask(selectedTask.id, { status: e.target.value as Status })}><option value="To Do">To Do</option><option value="In Progress">In Progress</option><option value="Review">Review</option><option value="Done">Done</option></select></div>
                  <div className="flex items-center"><div className="w-32 text-gray-400 text-sm">Priority</div><select className="text-sm bg-gray-50 px-2 py-1 rounded" value={selectedTask.priority} onChange={e => updateTask(selectedTask.id, { priority: e.target.value as Priority })}><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Urgent">Urgent</option></select></div>
                  <div className="flex items-center"><div className="w-32 text-gray-400 text-sm">Location</div><input type="text" className="text-sm bg-gray-50 px-2 py-1 rounded outline-none" value={selectedTask.location || ''} onChange={e => updateTask(selectedTask.id, { location: e.target.value })} placeholder="Add location..." /></div>
                </div>
                <div className="h-px bg-gray-100 my-8" />
                <textarea className="w-full min-h-[150px] text-gray-700 outline-none resize-none bg-transparent" value={selectedTask.description} onChange={e => updateTask(selectedTask.id, { description: e.target.value })} placeholder="Add description..." />
              </div>
            </div>
          </>
        )}

        {/* Sync Modal */}
        {isSyncModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4" onClick={() => setIsSyncModalOpen(false)}>
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                      <RefreshCw size={24} className={`text-blue-600 ${isSyncing ? 'animate-spin' : ''}`} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Google Tasks Integration</h2>
                      <p className="text-sm text-gray-500">Sync and intelligently map your external tasks.</p>
                    </div>
                  </div>
                  <button onClick={() => setIsSyncModalOpen(false)} className="text-gray-400 hover:bg-gray-100 p-2 rounded-lg"><X size={20} /></button>
                </div>

                {!isGoogleConnected ? (
                  <div className="text-center py-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
                    <RefreshCw size={48} className="text-gray-200 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-gray-800 mb-2">Connect your Google Account</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto mb-8">Authorize Nexus to read your Google Tasks and we'll use AI to organize them for you.</p>
                    <button onClick={handleSyncWithGoogle} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2 mx-auto">
                      <ExternalLink size={18} /> Connect Now
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-sm font-bold text-gray-600 uppercase tracking-widest">Connected to Google</span>
                      </div>
                      <button onClick={handleSyncWithGoogle} disabled={isSyncing} className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-2 disabled:opacity-50">
                        <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} /> {isSyncing ? 'Fetch & Enrich' : 'Fetch Tasks'}
                      </button>
                    </div>

                    <div className="max-h-80 overflow-y-auto space-y-3">
                      {stagedTasks.length === 0 ? (
                        <div className="text-center py-12 text-gray-400 italic">No tasks fetched. Click "Fetch Tasks" to begin.</div>
                      ) : (
                        stagedTasks.map((task, idx) => (
                          <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center gap-4 animate-in slide-in-from-bottom-2" style={{ animationDelay: `${idx * 50}ms` }}>
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Raw: "{task.rawTitle}"</div>
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="font-bold text-gray-800">{task.title}</span>
                                <ArrowRight size={14} className="text-gray-300" />
                                <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded shadow-sm">{projects.find(p => p.id === task.projectId)?.name}</span>
                                {task.location && <span className="text-[10px] font-bold bg-green-100 text-green-700 px-1.5 py-0.5 rounded shadow-sm flex items-center gap-1"><MapPin size={8} />{task.location}</span>}
                              </div>
                              <p className="text-xs text-gray-500 truncate">{task.description}</p>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-1 rounded border ${task.priority === 'Urgent' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-gray-100 text-gray-600'}`}>{task.priority}</span>
                          </div>
                        ))
                      )}
                    </div>

                    {stagedTasks.length > 0 && (
                      <button onClick={handleImportTasks} className="w-full py-4 bg-gray-900 text-white font-bold rounded-2xl shadow-xl hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                        <Plus size={20} /> Import {stagedTasks.length} Enriched Tasks
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Create Project Modal */}
        {isCreateProjectOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4" onClick={() => setIsCreateProjectOpen(false)}>
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6" onClick={e => e.stopPropagation()}>
              <h2 className="text-xl font-bold mb-6">Create Project</h2>
              <input placeholder="Project Name" className="w-full text-lg font-bold border-b-2 mb-4 outline-none" value={newProjectData.name} onChange={e => setNewProjectData({...newProjectData, name: e.target.value})} />
              <button onClick={handleCreateProject} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold">Create</button>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-4 bg-gray-900 text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-2xl">
            {toast.type === 'ai' ? <Sparkles size={18} className="text-purple-400" /> : <Info size={18} className="text-blue-400" />}
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        )}
      </main>
    </div>
  );
}
