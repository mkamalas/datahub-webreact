import { Image } from 'antd';
import styled from 'styled-components';
import React, { useEffect, useState } from 'react';
import { DataPlatformInstanceRec } from '../shared';
import { SecureAppProfileSelector } from './SecureAppProfileSelector';

// component to select all roles for each modality

type SecureInformationProps = {
    originalModalities: any[];
    modalities: DataPlatformInstanceRec[];
    isProductVersionEnabled: boolean;
    isPublished: boolean;
    onSecureRolesSelect: (modalityRoles: any) => void;
};

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

export const SecureInformation = ({
    originalModalities,
    modalities,
    isProductVersionEnabled,
    isPublished,
    onSecureRolesSelect,
}: SecureInformationProps): JSX.Element => {

    const [modalityRoles, setModalityRoles] = useState<{}>({});
    useEffect(() => {
        let isModalityRolesSet = false;
        if (modalities.length === 0) {
            isModalityRolesSet = true;
            return;
        }

        if (Object.keys(modalityRoles).length !== modalities.length) {
            isModalityRolesSet = false;
            return;
        }
        let updateModalityRolesSet = true;

        Object.keys(modalityRoles).forEach((key) => {
            if (modalityRoles[key].length === 0) { updateModalityRolesSet = false; };
        });
        isModalityRolesSet = updateModalityRolesSet;

        if (isModalityRolesSet) {
            onSecureRolesSelect?.(modalityRoles)
        } else {
            onSecureRolesSelect?.({})
        }

    }, [modalityRoles])

    return (
        <div style={{ padding: '10px 0px' }}>
            {
                modalities.map((modality) => {
                    return (
                        <SecureAppProfileSelector
                            originalModality={originalModalities.find((originalModality) => originalModality?.platformInstance?.urn === modality.urn)}
                            dataPlatformInstanceUrn={modality.urn}
                            dataPlatformInstanceId={modality?.dataPlatformInstanceId}
                            dataPlatformUrn={modality?.dataPlatformUrn}
                            dataPlatformDisplayName={modality?.dataPlatformDisplayName}
                            secureBackedDataProducts={modality?.secureBackedDataProducts}
                            isProductVersionEnabled={isProductVersionEnabled}
                            isPublished={isPublished}
                            onSelectRoles={(role, platformInstanceUrn, platformUrn) => {
                                setModalityRoles({
                                    ...modalityRoles,
                                    [platformInstanceUrn]: [...role]
                                });
                            }}
                        />
                    )
                })
            }
        </div>
    )
}