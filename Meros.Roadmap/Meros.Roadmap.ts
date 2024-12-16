//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Project from '../Meros.Project/Meros.Project'
import * as Protocol from '../Meros.Protocol/Meros.Protocol'


export const EventEntity: Type<EventEntity> = new Type<EventEntity>("Event");
export interface EventEntity extends Entities.Entity {
  Type: "Event";
  project: Entities.Lite<Project.ProjectEntity>;
  date: string /*DateOnly*/;
  name: string;
  color: string | null;
  description: string | null;
}

export namespace EventOperation {
  export const Save : Operations.ExecuteSymbol<EventEntity> = registerSymbol("Operation", "EventOperation.Save");
  export const Delete : Operations.DeleteSymbol<EventEntity> = registerSymbol("Operation", "EventOperation.Delete");
}

export const MilestoneRoadmapMixin: Type<MilestoneRoadmapMixin> = new Type<MilestoneRoadmapMixin>("MilestoneRoadmapMixin");
export interface MilestoneRoadmapMixin extends Entities.MixinEntity {
  Type: "MilestoneRoadmapMixin";
  roadmapTopic: Entities.Lite<RoadmapTopicEntity> | null;
}

export const RoadmapEntity: Type<RoadmapEntity> = new Type<RoadmapEntity>("Roadmap");
export interface RoadmapEntity extends Entities.Entity {
  Type: "Roadmap";
  project: Entities.Lite<Project.ProjectEntity>;
  name: string;
  startDate: string /*DateOnly*/;
  endDate: string /*DateOnly*/;
  events: Entities.MList<EventEntity>;
}

export namespace RoadmapMessage {
  export const StartDate: MessageKey = new MessageKey("RoadmapMessage", "StartDate");
  export const EndDate: MessageKey = new MessageKey("RoadmapMessage", "EndDate");
  export const RoadmapChart: MessageKey = new MessageKey("RoadmapMessage", "RoadmapChart");
  export const NewTopic: MessageKey = new MessageKey("RoadmapMessage", "NewTopic");
  export const NewEvent: MessageKey = new MessageKey("RoadmapMessage", "NewEvent");
  export const NewMilestone: MessageKey = new MessageKey("RoadmapMessage", "NewMilestone");
  export const DownloadChart: MessageKey = new MessageKey("RoadmapMessage", "DownloadChart");
  export const SecondRenderMode: MessageKey = new MessageKey("RoadmapMessage", "SecondRenderMode");
}

export const RoadmapModel: Type<RoadmapModel> = new Type<RoadmapModel>("RoadmapModel");
export interface RoadmapModel extends Entities.ModelEntity {
  Type: "RoadmapModel";
  hideLines: boolean;
}

export namespace RoadmapOperation {
  export const Save : Operations.ExecuteSymbol<RoadmapEntity> = registerSymbol("Operation", "RoadmapOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoadmapEntity> = registerSymbol("Operation", "RoadmapOperation.Delete");
}

export const RoadmapTopicEntity: Type<RoadmapTopicEntity> = new Type<RoadmapTopicEntity>("RoadmapTopic");
export interface RoadmapTopicEntity extends Entities.Entity {
  Type: "RoadmapTopic";
  roadmap: Entities.Lite<RoadmapEntity>;
  name: string;
  color: string;
  milestones: Entities.MList<Protocol.MilestoneEntity>;
}

export namespace RoadmapTopicOperation {
  export const Save : Operations.ExecuteSymbol<RoadmapTopicEntity> = registerSymbol("Operation", "RoadmapTopicOperation.Save");
  export const Delete : Operations.DeleteSymbol<RoadmapTopicEntity> = registerSymbol("Operation", "RoadmapTopicOperation.Delete");
  export const ClearRoadmapTopic : Operations.ExecuteSymbol<Protocol.MilestoneEntity> = registerSymbol("Operation", "RoadmapTopicOperation.ClearRoadmapTopic");
}

