import { Modal } from 'antd';
import { useState, useEffect, useRef } from 'react';
import { NewStyledButton } from '../../shared/styleUtils';
import { UserSelection } from './DataAccessGroupRegistrationPage';
import { GetHcdpIdentityQuery, useGetHcdpIdentityQuery } from '@src/graphql/hcdpIdentity.generated';
import { isServiceAccount, createUserProps } from './AccessGroupManager';
import { getCountryName } from './HcdpIdentityContext';

export const queryResultToHcdpIdentity = (
    hcdpIdentity?: GetHcdpIdentityQuery['hcdpIdentity'],
) => {
    return {
        urn: hcdpIdentity?.urn,
        resourceGroupId: hcdpIdentity?.dataAccessGroupId,
        aideId: hcdpIdentity?.info?.aideID,
        resourceGroupAlias:  hcdpIdentity?.info?.resourceGroupAlias,
        aideIdTerm: hcdpIdentity?.info?.aideIdTerm || undefined,
        members: hcdpIdentity?.members?.map((member) => { 
                  return {
                      user: createUserProps(member?.user),
                      status: member?.status,
                      statusDate: member?.lastModified?.time,
                      role: member?.role,
                      country: getCountryName(member?.user?.properties?.countryCode),
                      department: member?.user?.properties?.departmentName || '',
                      isServiceAccount: isServiceAccount(member?.user),
                  };
              }),
    };
}

export const MembersSelectorModal = (
    {
        visible,
        properties,
        userData,
        setUserData,
        userChanges = false,
        setUserChanges,
        aideCompliant,
        allowedRole,
        setAllowedRole,
        onCancel,
        finishSetup,
    }: {
        visible: boolean;
        properties?: any;
        userData: any,
        setUserData: any,
        userChanges?: boolean,
        setUserChanges: any,
        aideCompliant: any,
        allowedRole: any,
        setAllowedRole: any,
        onCancel: any,
        finishSetup? (userData: any): void;
    }
): JSX.Element => {
    const {
        dataAccessGroupName,
        dataAccessGroupId,
    } = properties;

    const hcdpIdentityUrn = 'urn:li:hcdpIdentity:'.concat(dataAccessGroupId || '');

    // State for API data
    const [apiData, setApiData] = useState<Array<any>>([]);
    
    // Component state
    const [localUserData, setLocalUserData] = useState<Array<any>>([]);
    const [resetState, setResetState] = useState(false); // Combined reset state
    const [modalKey, setModalKey] = useState(Date.now());
    
    // Original data reference
    const originalData = useRef<any[]>([]);
    
    // Get fresh data from API
    const { data, refetch } = useGetHcdpIdentityQuery({
        variables: { urn: hcdpIdentityUrn },
    });
    
    // Store API data when it loads
    useEffect(() => {
        if (data?.hcdpIdentity) {
            const identityData = queryResultToHcdpIdentity(data.hcdpIdentity);
            if (identityData?.members) {
                setApiData(identityData.members);
            }
        }
    }, [data]);
    
    // When modal opens, refresh data and initialize state
    useEffect(() => {
        if (visible) {
            // Force refetch from API
            refetch().then(() => {
                let initialData;
                
                // Use API data if available
                if (apiData && apiData.length > 0) {
                    initialData = [...apiData];
                } else {
                    initialData = userData || [];
                }
                
                // Store original data and set local state
                originalData.current = [...initialData];
                setLocalUserData([...initialData]);
                
                // Update parent state with the authentic data
                setUserData([...initialData]);
                
                // Force reset of UI state
                setResetState(true);
            });
        }
    }, [visible, refetch, apiData]);
    
    // Handle submit - sync local state to parent
    const submitSetup = () => {
        setUserData([...localUserData]);
        if (finishSetup) {
            finishSetup(localUserData);
        }
    };
    
    // Handle cancel - reset everything to original state
    const submitCancel = () => {
        // Choose reset data source (API first, then original)
        let resetData;
        
        if (apiData && apiData.length > 0) {
            resetData = [...apiData];
        } else if (originalData.current && originalData.current.length > 0) {
            resetData = [...originalData.current];
        } else {
            resetData = [];
        }
        
        // Update local and parent state
        setLocalUserData(resetData);
        setUserData(resetData);
        
        // Force complete UI reset
        setResetState(true);
        
        // Reset changes flag
        setUserChanges(false);
        
        // Force complete component remount on next open
        setModalKey(Date.now());
        
        // Call parent handler
        onCancel();
    };

    return (
        <Modal
            title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{dataAccessGroupName}</span>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={submitCancel}
                            id="access-grp-members-tab-edit-cancel-changes-btn"
                            style={{ fontSize: '12px', padding: '0 10px' }}
                        >
                            Cancel
                        </NewStyledButton>
                        {
                            userChanges &&
                            <NewStyledButton
                                isPrimary
                                baseColor="#0066F5"
                                type="primary"
                                htmlType="submit"
                                onClick={submitSetup}
                                id="access-grp-members-tab-edit-submit-changes-btn"
                                style={{ fontSize: '12px', padding: '0 10px' }}
                            >
                                Submit
                            </NewStyledButton>
                        }
                    </div>
                </div>
            }
            open={visible}
            footer={null}
            closable={false}
            width="80%"
            style={{ maxHeight: '80vh', overflowY: 'auto' }}
        >
            <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                <UserSelection
                    key={modalKey} // Force complete remount on cancel
                    properties={properties}
                    userData={localUserData}
                    setUserData={setLocalUserData}
                    setUserChanges={setUserChanges}
                    userChanges={userChanges}
                    aideCompliant={aideCompliant}
                    allowedRole={allowedRole}
                    setAllowedRole={setAllowedRole}
                    hideAddMember={false}
                    isProfileAccessGroupPage={false}
                    resetState={resetState}
                />
            </div>
        </Modal>
    );
};
