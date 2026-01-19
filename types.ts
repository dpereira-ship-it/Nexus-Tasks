
export type Status = 'To Do' | 'In Progress' | 'Review' | 'Done';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assigneeId?: string;
  projectId: string;
  createdAt: string;
  dueDate?: string;
  location?: string;
  attachments?: Attachment[];
  source?: 'google_tasks' | 'nexus';
  externalId?: string;
}

export interface Project {
  id: string;
  name: string;
  icon: string;
  description: string;
  members: string[]; // User IDs
}

export interface Workspace {
  id: string;
  name: string;
  projects: Project[];
}

export type NotificationType = 'task_created' | 'ai_generated' | 'status_change' | 'mention' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  userAvatar?: string;
}
