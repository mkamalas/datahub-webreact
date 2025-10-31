import React, { useEffect, useState } from 'react';
import { Modal, message, notification } from 'antd';
import { LinkedResourceRec, LinkedResourcesSelector } from './LinkedResourcesSelector';
import { NewStyledButton } from '../../shared/styleUtils';

const LinkedResourceSelectorModal = ({ properties, finishSetup }: { properties?: any; finishSetup: (linkedResources: any) => void }): JSX.Element => {
    const {
        isVisible,
        onClose,
        setLinkedResourcesModalChanges,
        setLinkedResourcesModal,
        linkedResourcesModal,
        mode,
        urn,
        aideCompliant,
        dataAccessGroupId,
        dataAccessGroupName,
        userData,
        allowedRole
    } = properties;

    const [changesExist, setChangesExist] = useState(false);
    const [linkedResources, setLinkedResources] = useState<LinkedResourceRec[]>(linkedResourcesModal);

    const submitSetup = () => {
        setLinkedResourcesModalChanges(changesExist);
        setLinkedResourcesModal(linkedResources);
        finishSetup(linkedResources);
    }

    const submitCancel = () => {
        setLinkedResources(linkedResourcesFromDB);
        setChangesExist(false);
        onClose();
    }
    

    const [linkedResourcesFromDB, setLinkedResourcesFromDB] = useState<LinkedResourceRec[]>([]);


    return (
        <>
            {isVisible && (
                <Modal
                    title={
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 'bold' }}>{dataAccessGroupName?.dataAccessGroupName +" "+ "Resources"}</span>
                
                            {/* Buttons in Header */}
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    onClick={submitCancel}
                                    style={{ fontSize: '12px', padding: '0 10px' }}
                                >
                                    Cancel
                                </NewStyledButton>
                
                                {changesExist && (
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        type="primary"
                                        htmlType="submit"
                                        onClick={submitSetup}
                                        id="access-grp-members-tab-submit-changes-btn"
                                        style={{ fontSize: '12px', padding: '0 10px' }}
                                    >
                                        Submit
                                    </NewStyledButton>
                                )}
                            </div>
                        </div>
                    }
                    visible={isVisible}
                    footer={null}
                    closable={false}
                    width="90%"
                    style={{ maxHeight: '80vh', overflowY: 'auto' }}
                >
                    <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                        <LinkedResourcesSelector
                            hideAddResource={false}
                            userData={userData}
                            allowedRole={allowedRole}
                            linkedResources={linkedResources}
                            setLinkedResources={setLinkedResources}
                            dataAccessGroupId={dataAccessGroupId?.dataAccessGroupId}
                            setLinkedResourcesChanges={setChangesExist}
                            aideCompliant={aideCompliant}
                            isProfileAccessGroupPage={true}
                            linkedResourcesChanges={changesExist}
                            setLinkedResourcesFromDB={(data: LinkedResourceRec[]) => setLinkedResourcesFromDB(data)}
                        />
                    </div>
                </Modal>
            )}
        </>
    );
};

export default LinkedResourceSelectorModal;