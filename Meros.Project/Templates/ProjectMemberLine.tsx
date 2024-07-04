import React from "react";
import { EntityLine, LineBaseProps, TypeContext } from "@framework/Lines";
import { Lite } from "@framework/Signum.Entities";
import { ExternalProjectMemberEntity, IProjectMember, ProjectEntity, ProjectMemberEntity } from "../Meros.Project";
import { EntityLineProps } from "../../../Framework/Signum/React/Lines/EntityLine";

export default function ProjectMemberLine<T extends IProjectMember | Lite<IProjectMember> | null>({ project, ...p }: EntityLineProps<T> & { project: Lite<ProjectEntity> }): React.JSX.Element {
  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: project, frozen: true }] },
        [ExternalProjectMemberEntity.typeName]: { queryName: ExternalProjectMemberEntity, filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: project, frozen: true },] },
      }}
    />
  );
}
             
