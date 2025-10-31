import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import { useGetGlossaryNodeWithMultiLevelChildrenQuery } from '../../../graphql/glossaryNode.generated';
import { GlossaryTerm } from '../../../types.generated';

interface MasterDataRestrictionDropdownProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    placeholder?: string;
    glossaryNodeUrn: string;
}

export const MasterDataRestrictionDropdown = ({
    value,
    disabled,
    onChange,
    placeholder,
    glossaryNodeUrn,
}: MasterDataRestrictionDropdownProps): JSX.Element => {
    
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };

    const { data, loading, error } = useGetGlossaryNodeWithMultiLevelChildrenQuery({
        variables: {
            urn: glossaryNodeUrn,
        },
        skip: !glossaryNodeUrn,
    });

    function getData() {
        if (!data?.glossaryNode?.children?.relationships) return [];

        const allTerms: GlossaryTerm[] = [];

        // Helper function to recursively extract glossary terms
        const extractTermsFromNode = (relationships: any[]) => {
            relationships.forEach((relationship) => {
                const entity = relationship.entity;
                if (entity) {
                    if (entity.__typename === 'GlossaryTerm') {
                        allTerms.push(entity as GlossaryTerm);
                    } else if (entity.__typename === 'GlossaryNode' && entity.children?.relationships) {
                        // Recursively extract from nested nodes
                        extractTermsFromNode(entity.children.relationships);
                    }
                }
            });
        };

        extractTermsFromNode(data.glossaryNode.children.relationships);

        // Remove duplicates and sort
        const uniqueTerms = allTerms.filter((term, index, self) => 
            index === self.findIndex(t => t.urn === term.urn)
        );

        const sortedResults = uniqueTerms.sort((a, b) => 
            (a?.properties?.name || 'NA').localeCompare(b?.properties?.name || 'NA')
        );

        return sortedResults.map(({ urn, properties }) => ({
            value: JSON.stringify({ urn, name: properties?.name || 'NA' }),
            label: properties?.name || 'NA',
        }));
    }

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching master data restriction options: ${error.message}`, 5);
        }
    }, [loading, error]);

    return (
        <>
            {loading && <Typography.Paragraph>Loading master data restriction options...</Typography.Paragraph>}
            {!loading && !error && (
                <Select
                    size="large"
                    className="multi-select-dropdown-large"
                    mode="multiple"
                    options={getData()}
                    value={value}
                    notFoundContent={loading ? <Spin size="small" /> : null}
                    disabled={disabled}
                    onChange={handleMultiSelect}
                    showArrow={true}
                    suffixIcon={<DownOutlined />}
                    placeholder={placeholder || "Select master data restriction options..."}
                />
            )}
        </>
    );
};