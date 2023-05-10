import * as React from 'react'
import { getToString, JavascriptMessage, Lite, SearchMessage } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import ContextMenu, { ContextMenuPosition } from '@framework/SearchControl/ContextMenu';
import { Dropdown } from 'react-bootstrap';
import { BoardMessage } from '../Agile360.Working';
import { classes } from '@framework/Globals';
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto';


export interface UserSelectorProps {
  onOpen?: () => void;
  user: Lite<UserEntity> | null | undefined;
  onChange: (user: Lite<UserEntity> | undefined) => void;
  users?: Lite<UserEntity>[];
}

export function UserSelector({ user, onChange, users, onOpen }: UserSelectorProps) {

  const [contextMenu, setContextMenu] = React.useState<ContextMenuPosition | undefined>(undefined);

  function handleOnOpen(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    e.stopPropagation();
    onOpen && onOpen();
    console.log("onOpen");
    if (contextMenu)
      setContextMenu(undefined);
    else
      setContextMenu(ContextMenu.getPositionElement(e.currentTarget));
  }

  function handleOnHide(e: MouseEvent | TouchEvent) {
    if (aRef.current!.contains(e.target as Element) || e.target == aRef.current)
      return;

    setContextMenu(undefined)
  }

  var aRef = React.useRef<HTMLAnchorElement>(null);

  return (
    <div className="d-flex">
      <a href="" onClick={handleOnOpen} className="user-button" ref={aRef}>
        {user == null ? <FontAwesomeIcon icon="circle-user" /> : <SmallProfilePhoto user={user} />}
      </a>
      {contextMenu &&
        <ContextMenu position={contextMenu!} onHide={handleOnHide}>
          <Dropdown.Item onClick={e => { e.stopPropagation(); onChange(undefined); }}><FontAwesomeIcon icon="circle-user" className="user-circle-none" style={{ fontSize: "22px", verticalAlign: "-5px" }} /> {BoardMessage.NoOne.niceToString()}</Dropdown.Item>
          {users && users.map(u => <Dropdown.Item key={u.id} onClick={e => { e.stopPropagation(); onChange(u); }}>
            <span className="d-flex align-items-center"> <SmallProfilePhoto user={u} /> &nbsp;{getToString(u)}</span></Dropdown.Item>)}
        </ContextMenu>
      }
    </div>
  );
}
