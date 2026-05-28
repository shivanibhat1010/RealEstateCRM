import {
  Box,
  Button,
  Heading,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import Card from "components/card/Card";
import { useEffect, useState } from "react";
import { IoIosArrowBack } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import { getApi } from "services/api";

export default function UserActivity() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const border = useColorModeValue("gray.200", "whiteAlpha.300");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getApi("api/reporting/user-activity");
        if (!cancelled && res?.status === 200) {
          setRows(res.data || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Box>
      <Card p={4} mb={4}>
        <Button
          leftIcon={<IoIosArrowBack />}
          size="sm"
          variant="brand"
          mb={4}
          onClick={() => navigate(-1)}
        >
          Back
        </Button>
        <Heading size="md" mb={2}>
          User activity (detailed)
        </Heading>
        <Text fontSize="sm" color="gray.600" mb={4}>
          Emails, calls, and SMS counts are lifetime totals logged on each user.
          Tasks, meetings, and leads show records created by that user.
        </Text>
      </Card>
      <Card overflowX="auto">
        <Table size="sm" variant="simple">
          <Thead>
            <Tr>
              <Th borderColor={border}>User</Th>
              <Th borderColor={border}>Role</Th>
              <Th borderColor={border} isNumeric>
                Emails
              </Th>
              <Th borderColor={border} isNumeric>
                Calls
              </Th>
              <Th borderColor={border} isNumeric>
                SMS
              </Th>
              <Th borderColor={border} isNumeric>
                Tasks
              </Th>
              <Th borderColor={border} isNumeric>
                Meetings
              </Th>
              <Th borderColor={border} isNumeric>
                Leads
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {loading ? (
              <Tr>
                <Td colSpan={8} borderColor={border}>
                  Loading…
                </Td>
              </Tr>
            ) : rows.length === 0 ? (
              <Tr>
                <Td colSpan={8} borderColor={border}>
                  No users found.
                </Td>
              </Tr>
            ) : (
              rows.map((r) => (
                <Tr key={r._id}>
                  <Td borderColor={border}>
                    <Text fontWeight="600">
                      {r.firstName || ""} {r.lastName || ""}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {r.username}
                    </Text>
                  </Td>
                  <Td borderColor={border}>{r.role || "—"}</Td>
                  <Td borderColor={border} isNumeric>
                    {r.emailsSent ?? 0}
                  </Td>
                  <Td borderColor={border} isNumeric>
                    {r.outboundCalls ?? 0}
                  </Td>
                  <Td borderColor={border} isNumeric>
                    {r.textsSent ?? 0}
                  </Td>
                  <Td borderColor={border} isNumeric>
                    {r.tasksCreated ?? 0}
                  </Td>
                  <Td borderColor={border} isNumeric>
                    {r.meetingsCreated ?? 0}
                  </Td>
                  <Td borderColor={border} isNumeric>
                    {r.leadsCreated ?? 0}
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </Card>
    </Box>
  );
}
